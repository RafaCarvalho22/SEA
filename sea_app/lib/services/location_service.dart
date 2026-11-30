import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart' show kIsWeb, debugPrint;
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'logging_service.dart';

class LocationException implements Exception {
  final String message;
  LocationException(this.message);
  @override
  String toString() => message;
}

/// Resultado de uma busca de endereço por texto (ver [LocationService.buscarEnderecos]).
class EnderecoSugestao {
  final String descricao;
  final double latitude;
  final double longitude;
  EnderecoSugestao({
    required this.descricao,
    required this.latitude,
    required this.longitude,
  });
}

/// Serviço responsável por capturar a localização atual do cidadão,
/// usada ao criar uma ocorrência (ver seção 10 do escopo).
///
/// Estratégia em duas etapas, para garantir que o app sempre consiga uma
/// localização utilizável:
///  1) Tenta o GPS/localização do navegador (mais preciso).
///  2) Se falhar ou demorar demais (sem GPS, permissão do SO bloqueada,
///     rede sem Wi-Fi, etc.), cai para localização aproximada por IP —
///     que só depende de internet, não de permissão de localização nem
///     de hardware de GPS.
///
/// Também oferece [buscarEnderecos], para o cidadão ajustar manualmente a
/// localização digitando o nome da rua.
class LocationService {
  static const _tempoLimiteGps = Duration(seconds: 12);
  static const _tempoLimiteIp = Duration(seconds: 10);

  /// Acima desse valor de "accuracy" (em metros), consideramos que a
  /// posição veio do fallback por IP (aproximada), não do GPS real.
  static const distanciaAproximadaMinima = 1000.0;

  Future<Position> obterLocalizacaoAtual() async {
    try {
      return await _obterPorGps().timeout(_tempoLimiteGps);
    } catch (e, s) {
      debugPrint('GPS/localização do navegador falhou, tentando por IP: $e\n$s');
      LoggingService.instance.aviso(
        'localizacao',
        'GPS/navegador falhou, usando localização por IP',
        {'erro': e.toString()},
      );
      try {
        return await _obterPorIp().timeout(_tempoLimiteIp);
      } catch (e2, s2) {
        debugPrint('Localização por IP também falhou: $e2\n$s2');
        LoggingService.instance.erro(
          'localizacao',
          'GPS e localização por IP falharam',
          {'erroGps': e.toString(), 'erroIp': e2.toString()},
        );
        throw LocationException(
          'Não foi possível obter sua localização por GPS nem por IP.\n\n'
          'Verifique sua conexão com a internet e tente novamente. Se o '
          'problema continuar, você ainda pode confirmar a ocorrência — '
          'a equipe poderá solicitar o endereço pelo chat.',
        );
      }
    }
  }

  Future<Position> _obterPorGps() async {
    final servicoAtivo = await Geolocator.isLocationServiceEnabled();
    if (!servicoAtivo) {
      throw LocationException('Localização desativada no dispositivo/navegador.');
    }

    LocationPermission permissao = await Geolocator.checkPermission();
    if (permissao == LocationPermission.denied) {
      permissao = await Geolocator.requestPermission();
      if (permissao == LocationPermission.denied) {
        throw LocationException('Permissão de localização negada.');
      }
    }

    if (permissao == LocationPermission.deniedForever) {
      throw LocationException('Permissão de localização negada permanentemente.');
    }

    // No navegador/desktop, exigir alta precisão (GPS) costuma travar
    // indefinidamente quando não há chip de GPS — usamos a menor precisão
    // possível na web (resolve via Wi-Fi/IP do próprio navegador, mais
    // rápido e tolerante) e "high" no app nativo (celular), onde o GPS
    // existe de fato.
    return Geolocator.getCurrentPosition(
      desiredAccuracy: kIsWeb ? LocationAccuracy.lowest : LocationAccuracy.high,
    );
  }

  /// Localização aproximada baseada no IP público — funciona mesmo sem
  /// permissão de localização e sem GPS, desde que haja internet.
  /// Serve como último recurso: a precisão é de cidade/região, não exata.
  ///
  /// Usamos ipwho.is (em vez de outras APIs de IP) porque ela permite
  /// chamadas diretas do navegador (CORS liberado) — a maioria das APIs
  /// gratuitas de geolocalização por IP bloqueia isso e falha com
  /// "Failed to fetch" quando chamada de dentro do Flutter Web.
  Future<Position> _obterPorIp() async {
    final resposta =
        await http.get(Uri.parse('https://ipwho.is/')).timeout(_tempoLimiteIp);
    if (resposta.statusCode != 200) {
      throw Exception('Falha ao consultar localização por IP (HTTP ${resposta.statusCode}).');
    }
    final dados = jsonDecode(resposta.body) as Map<String, dynamic>;
    if (dados['success'] == false) {
      throw Exception('Serviço de localização por IP recusou a consulta.');
    }
    final lat = (dados['latitude'] as num?)?.toDouble();
    final lon = (dados['longitude'] as num?)?.toDouble();
    if (lat == null || lon == null) {
      throw Exception('Resposta de localização por IP sem coordenadas.');
    }
    return Position(
      latitude: lat,
      longitude: lon,
      timestamp: DateTime.now(),
      // "accuracy" alta (em metros) sinaliza que é uma posição aproximada
      // (por IP/cidade), não uma leitura exata de GPS — ver
      // [distanciaAproximadaMinima], usado na tela para avisar o usuário.
      accuracy: 5000,
      altitude: 0,
      altitudeAccuracy: 0,
      heading: 0,
      headingAccuracy: 0,
      speed: 0,
      speedAccuracy: 0,
    );
  }

  /// Reconhece um CEP digitado com ou sem hífen (ex.: "01310-100" ou
  /// "01310100"), ignorando espaços nas pontas.
  static final _regexCep = RegExp(r'^\d{5}-?\d{3}$');

  /// Busca sugestões de endereço a partir de um texto digitado (nome de
  /// rua, bairro, CEP etc.), para o cidadão poder ajustar manualmente a
  /// localização antes de confirmar a ocorrência.
  ///
  /// Se o texto digitado tiver o formato de um CEP, busca primeiro pelo
  /// CEP (mais rápido e preciso); caso contrário — ou se o CEP não for
  /// encontrado — cai para a busca livre por nome de rua/bairro via
  /// Nominatim (OpenStreetMap, libera chamadas diretas do navegador via
  /// CORS e não exige chave de API).
  Future<List<EnderecoSugestao>> buscarEnderecos(String consulta) async {
    final texto = consulta.trim();
    if (texto.length < 3) return [];

    if (_regexCep.hasMatch(texto)) {
      final porCep = await _buscarPorCep(texto);
      if (porCep != null) return [porCep];
    }

    final uri = Uri.https('nominatim.openstreetmap.org', '/search', {
      'q': texto,
      'format': 'json',
      'addressdetails': '1',
      'limit': '6',
    });

    final resposta = await http
        .get(uri, headers: {'Accept-Language': 'pt-BR'})
        .timeout(const Duration(seconds: 10));
    if (resposta.statusCode != 200) {
      throw Exception('Falha ao buscar endereços (HTTP ${resposta.statusCode}).');
    }

    final lista = jsonDecode(resposta.body) as List;
    return lista.map((item) {
      final mapa = item as Map<String, dynamic>;
      return EnderecoSugestao(
        descricao: mapa['display_name'] as String,
        latitude: double.parse(mapa['lat'] as String),
        longitude: double.parse(mapa['lon'] as String),
      );
    }).toList();
  }

  /// Busca um endereço a partir de um CEP usando a API pública do ViaCEP
  /// (também libera CORS, gratuita e sem chave de API).
  ///
  /// O ViaCEP retorna o logradouro/bairro/cidade/UF, mas não latitude e
  /// longitude — por isso, em seguida, geocodificamos o endereço
  /// encontrado via Nominatim para obter as coordenadas.
  ///
  /// Retorna `null` se o CEP não existir ou se alguma das duas consultas
  /// falhar; quem chamar deve, nesse caso, cair para a busca livre por
  /// texto.
  Future<EnderecoSugestao?> _buscarPorCep(String cep) async {
    final cepLimpo = cep.replaceAll(RegExp(r'\D'), '');
    if (cepLimpo.length != 8) return null;

    try {
      final uriCep = Uri.https('viacep.com.br', '/ws/$cepLimpo/json/');
      final respostaCep = await http.get(uriCep).timeout(const Duration(seconds: 10));
      if (respostaCep.statusCode != 200) return null;

      final dadosCep = jsonDecode(respostaCep.body) as Map<String, dynamic>;
      if (dadosCep['erro'] == true) return null;

      final logradouro = (dadosCep['logradouro'] as String?) ?? '';
      final bairro = (dadosCep['bairro'] as String?) ?? '';
      final cidade = (dadosCep['localidade'] as String?) ?? '';
      final uf = (dadosCep['uf'] as String?) ?? '';
      final cepFormatado = '${cepLimpo.substring(0, 5)}-${cepLimpo.substring(5)}';

      final enderecoEncontrado = [logradouro, bairro, cidade, uf]
          .where((parte) => parte.trim().isNotEmpty)
          .join(', ');
      if (enderecoEncontrado.isEmpty) return null;

      final uriGeo = Uri.https('nominatim.openstreetmap.org', '/search', {
        'q': '$enderecoEncontrado, Brasil',
        'format': 'json',
        'addressdetails': '1',
        'limit': '1',
      });
      final respostaGeo = await http
          .get(uriGeo, headers: {'Accept-Language': 'pt-BR'})
          .timeout(const Duration(seconds: 10));
      if (respostaGeo.statusCode != 200) return null;

      final listaGeo = jsonDecode(respostaGeo.body) as List;
      if (listaGeo.isEmpty) return null;
      final item = listaGeo.first as Map<String, dynamic>;

      return EnderecoSugestao(
        descricao: '$enderecoEncontrado — CEP $cepFormatado',
        latitude: double.parse(item['lat'] as String),
        longitude: double.parse(item['lon'] as String),
      );
    } catch (e) {
      debugPrint('Busca por CEP falhou: $e');
      return null;
    }
  }

  /// Geocodificação reversa: a partir de coordenadas (GPS, IP ou pin no
  /// mapa), busca o nome da rua/endereço correspondente, para exibir ao
  /// cidadão em vez de latitude/longitude cruas.
  ///
  /// Usa a mesma API pública do Nominatim (OpenStreetMap). Retorna `null`
  /// se a consulta falhar ou não encontrar nada — quem chamar deve, nesse
  /// caso, continuar mostrando as coordenadas como alternativa.
  Future<String?> buscarEnderecoReverso(double latitude, double longitude) async {
    try {
      final uri = Uri.https('nominatim.openstreetmap.org', '/reverse', {
        'lat': latitude.toString(),
        'lon': longitude.toString(),
        'format': 'json',
        'addressdetails': '1',
        'zoom': '18',
      });

      final resposta = await http
          .get(uri, headers: {'Accept-Language': 'pt-BR'})
          .timeout(const Duration(seconds: 10));
      if (resposta.statusCode != 200) return null;

      final dados = jsonDecode(resposta.body) as Map<String, dynamic>;
      final nome = dados['display_name'] as String?;
      return (nome == null || nome.trim().isEmpty) ? null : nome;
    } catch (e) {
      debugPrint('Geocodificação reversa falhou: $e');
      return null;
    }
  }
}
