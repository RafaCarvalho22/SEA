import 'dart:convert';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import 'package:http_parser/http_parser.dart';
import 'package:mime/mime.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../utils/constants.dart';

/// Exceção padrão para erros de API, com mensagens amigáveis para o usuário.
class ApiException implements Exception {
  final String message;
  final int? statusCode;

  /// Código de erro de negócio enviado pelo backend, quando houver
  /// (ex.: [ApiService.codigoContaSuspensa]).
  final String? codigo;
  ApiException(this.message, {this.statusCode, this.codigo});

  bool get contaBloqueada =>
      codigo == ApiService.codigoContaSuspensa || codigo == ApiService.codigoContaRemovida;

  @override
  String toString() => message;
}

/// Mapeia um tipo MIME de imagem comum para a extensão de arquivo
/// correspondente. Usado para nomear o arquivo enviado no upload de forma
/// consistente com o Content-Type declarado (ver [ApiService.uploadFile]).
String? extensionFromMime(String mimeType) {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/gif':
      return 'gif';
    case 'image/webp':
      return 'webp';
    default:
      return null;
  }
}

/// Camada única de comunicação HTTP com o backend (Node/Express).
///
/// Todas as chamadas de rede da aplicação devem passar por aqui, para que
/// tratamento de erro, headers e token fiquem centralizados.
class ApiService {
  ApiService._internal();
  static final ApiService instance = ApiService._internal();

  /// Códigos que o backend manda quando a conta foi suspensa ou removida
  /// por um coordenador (ver backend/src/utils/contas.js).
  static const String codigoContaSuspensa = 'CONTA_SUSPENSA';
  static const String codigoContaRemovida = 'CONTA_REMOVIDA';

  /// Chamado quando uma requisição AUTENTICADA volta dizendo que a conta
  /// está suspensa/removida — o app encerra a sessão e mostra o motivo
  /// (ver main.dart). Não dispara no login: lá a própria tela já mostra
  /// a mensagem do erro.
  void Function(String mensagem, {required bool suspensa})? onContaBloqueada;

  final _storage = const FlutterSecureStorage();
  final String baseUrl = AppConfig.apiBaseUrl;

  Future<Map<String, String>> _headers({bool auth = true}) async {
    final headers = {'Content-Type': 'application/json'};
    if (auth) {
      final token = await _storage.read(key: StorageKeys.authToken);
      if (token != null) headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  Uri _uri(String path) => Uri.parse('$baseUrl$path');

  Future<dynamic> get(String path, {bool auth = true}) async {
    return _handle(() async => http
        .get(_uri(path), headers: await _headers(auth: auth))
        .timeout(AppConfig.httpTimeout));
  }

  Future<dynamic> post(String path, Map<String, dynamic> body, {bool auth = true}) async {
    return _handle(() async => http
        .post(_uri(path), headers: await _headers(auth: auth), body: jsonEncode(body))
        .timeout(AppConfig.httpTimeout));
  }

  Future<dynamic> put(String path, Map<String, dynamic> body, {bool auth = true}) async {
    return _handle(() async => http
        .put(_uri(path), headers: await _headers(auth: auth), body: jsonEncode(body))
        .timeout(AppConfig.httpTimeout));
  }

  Future<dynamic> patch(String path, Map<String, dynamic> body, {bool auth = true}) async {
    return _handle(() async => http
        .patch(_uri(path), headers: await _headers(auth: auth), body: jsonEncode(body))
        .timeout(AppConfig.httpTimeout));
  }

  /// Envio de multipart (imagens) — usado por [OccurrenceService.enviarImagem].
  Future<dynamic> uploadFile(String path, String fieldName, String filePath) async {
    try {
      final uri = _uri(path);
      final request = http.MultipartRequest('POST', uri);
      request.headers.addAll(await _headers());

      // Detecta o tipo MIME real do arquivo (ex.: image/jpeg, image/png) a
      // partir do próprio conteúdo/extensão do caminho. Sem isso, o pacote
      // `http` NÃO adivinha o tipo automaticamente (isso mudou em versões
      // recentes do pacote) e envia "application/octet-stream" por padrão.
      // Fotos tiradas pela câmera (arquivo em cache, ex.:
      // /data/user/0/.../cache/xxxx.jpg) e imagens escolhidas na galeria
      // passam pelo mesmo caminho de código, então esse era o motivo de
      // ambos os fluxos falharem: o backend pode rejeitar (ou processar
      // incorretamente) um upload cujo Content-Type do arquivo não indica
      // que se trata de uma imagem.
      //
      // No Flutter Web não existe sistema de arquivos de verdade: o
      // "caminho" devolvido pela câmera/galeria (via camera/image_picker)
      // é, na prática, uma blob: URL do navegador — e
      // http.MultipartFile.fromPath() lança UnsupportedError nessa
      // plataforma, pois depende de dart:io. Por isso, no Web, buscamos os
      // bytes da própria blob URL primeiro (fetch dentro do navegador) e
      // usamos esses bytes tanto para farejar o tipo MIME real (a blob URL
      // não tem extensão no nome) quanto para montar o arquivo multipart.
      List<int>? bytesWeb;
      if (kIsWeb) {
        final respostaBlob = await http.get(Uri.parse(filePath));
        bytesWeb = respostaBlob.bodyBytes;
      }

      final mimeType = lookupMimeType(filePath, headerBytes: bytesWeb) ?? 'image/jpeg';
      final partesMime = mimeType.split('/');

      // Além do Content-Type, alguns backends validam o arquivo pela
      // EXTENSÃO do nome enviado (não só pelo mimetype). Por padrão,
      // MultipartFile.fromPath usa o nome de arquivo original — que, no
      // caso de uma foto tirada pela câmera, pode não ter uma extensão
      // reconhecida. Para garantir consistência, construímos nós mesmos
      // um nome de arquivo com a extensão correspondente ao MIME
      // detectado (ex.: "upload.jpg", "upload.png").
      final extensao = extensionFromMime(mimeType) ?? partesMime.last;
      final nomeArquivo = 'upload.$extensao';

      if (kIsWeb) {
        request.files.add(
          http.MultipartFile.fromBytes(
            fieldName,
            bytesWeb!,
            filename: nomeArquivo,
            contentType: MediaType(partesMime.first, partesMime.last),
          ),
        );
      } else {
        request.files.add(
          await http.MultipartFile.fromPath(
            fieldName,
            filePath,
            filename: nomeArquivo,
            contentType: MediaType(partesMime.first, partesMime.last),
          ),
        );
      }

      final streamed = await request.send().timeout(AppConfig.httpTimeout);
      final response = await http.Response.fromStream(streamed);
      // ignore: avoid_print
      print(
        '[uploadFile] POST $uri -> status ${response.statusCode} | '
        'campo=$fieldName | mime=$mimeType | arquivo=$nomeArquivo | body=${response.body}',
      );
      return _parse(response);
    } on ApiException catch (e) {
      // ignore: avoid_print
      print('[uploadFile] ApiException: ${e.message} (status ${e.statusCode})');
      rethrow;
    } catch (e) {
      // ignore: avoid_print
      print('[uploadFile] erro inesperado ao enviar $filePath: $e');
      throw ApiException('Falha no envio da imagem. Verifique sua conexão com a internet.');
    }
  }

  Future<dynamic> _handle(Future<http.Response> Function() call) async {
    try {
      final response = await call();
      return _parse(response);
    } on ApiException {
      rethrow;
    } on http.ClientException {
      throw ApiException('Não foi possível conectar ao servidor. Verifique sua conexão com a internet.');
    } catch (_) {
      throw ApiException('Não foi possível conectar ao servidor. Verifique sua conexão com a internet.');
    }
  }

  dynamic _parse(http.Response response) {
    final code = response.statusCode;
    if (code == 401) {
      // Numa requisição AUTENTICADA, 401 significa token inválido/expirado.
      // No login, significa credencial errada — dizer "sessão expirou" ali
      // confundiria quem só digitou a senha errada. Por isso usamos a
      // mensagem do backend quando ela vier.
      final eraAutenticada = response.request?.headers['Authorization'] != null;
      String msg = eraAutenticada
          ? 'Sua sessão expirou. Faça login novamente.'
          : 'E-mail/CPF ou senha inválidos.';
      if (!eraAutenticada) {
        try {
          final body = jsonDecode(response.body);
          if (body is Map && body['mensagem'] != null) {
            msg = body['mensagem'];
          } else if (body is Map && body['message'] != null) {
            msg = body['message'];
          }
        } catch (_) {}
      }
      throw ApiException(msg, statusCode: 401);
    }
    if (code >= 500) {
      throw ApiException('Erro no servidor. Tente novamente em instantes.', statusCode: code);
    }
    if (code >= 400) {
      String msg = 'Não foi possível concluir a operação.';
      String? codigo;
      try {
        final body = jsonDecode(response.body);
        // O backend do SEA responde erros como { mensagem: '...' }
        // (ver backend/src/middlewares/tratarErros.js).
        if (body is Map && body['mensagem'] != null) {
          msg = body['mensagem'];
        } else if (body is Map && body['message'] != null) {
          msg = body['message'];
        }
        if (body is Map && body['codigo'] is String) codigo = body['codigo'];
      } catch (_) {}

      final erro = ApiException(msg, statusCode: code, codigo: codigo);
      final eraAutenticada = response.request?.headers['Authorization'] != null;
      if (erro.contaBloqueada && eraAutenticada) {
        onContaBloqueada?.call(msg, suspensa: codigo == codigoContaSuspensa);
      }
      throw erro;
    }
    if (response.body.isEmpty) return null;
    return jsonDecode(response.body);
  }
}
