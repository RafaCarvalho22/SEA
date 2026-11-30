import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../models/mensagem.dart';
import '../models/usuario.dart';
import '../utils/constants.dart';
import 'api_service.dart';
import 'logging_service.dart';

/// Serviço responsável por login, cadastro, sessão e dados do usuário logado.
///
/// Estende [ChangeNotifier] para que a árvore de widgets (via Provider)
/// reaja automaticamente a mudanças de estado de autenticação.
///
/// Todas as chamadas passam pelo backend do SEA (Express + Prisma +
/// PostgreSQL) — ver rotas em backend/src/routes/auth.routes.js e
/// backend/src/routes/usuarios.routes.js.
class AuthService extends ChangeNotifier {
  final _storage = const FlutterSecureStorage();
  final _api = ApiService.instance;

  Usuario? _usuarioAtual;
  bool _carregando = false;

  Usuario? get usuarioAtual => _usuarioAtual;
  bool get estaLogado => _usuarioAtual != null;
  bool get carregando => _carregando;

  /// Restaura sessão salva ao abrir o app (verifica token salvo).
  Future<void> restaurarSessao() async {
    final token = await _storage.read(key: StorageKeys.authToken);
    if (token == null) return;

    try {
      final json = await _api.get('/usuarios/me');
      _usuarioAtual = _comFotoAbsoluta(Usuario.fromJson(json));
      idiomaChatDoUsuario = _usuarioAtual!.idiomaChat;
      LoggingService.instance.definirUsuario(_usuarioAtual!.id);
      LoggingService.instance.info('auth', 'Sessão restaurada com sucesso');
      notifyListeners();
    } catch (_) {
      await _storage.delete(key: StorageKeys.authToken);
    }
  }

  Future<void> login({required String emailOuCpf, required String senha}) async {
    _setCarregando(true);
    try {
      final json = await _api.post(
        '/auth/cidadao/login',
        {'login': emailOuCpf, 'senha': senha},
        auth: false,
      );
      final token = json['token'] as String;
      await _storage.write(key: StorageKeys.authToken, value: token);
      _usuarioAtual = _comFotoAbsoluta(Usuario.fromJson(json['usuario']));
      idiomaChatDoUsuario = _usuarioAtual!.idiomaChat;
      LoggingService.instance.definirUsuario(_usuarioAtual!.id);
      LoggingService.instance.info('auth', 'Login realizado com sucesso', {'login': emailOuCpf});
    } catch (e) {
      LoggingService.instance.aviso('auth', 'Falha no login', {'login': emailOuCpf, 'erro': e.toString()});
      rethrow;
    } finally {
      _setCarregando(false);
    }
  }

  Future<void> cadastrar({
    required String nomeCompleto,
    required String cpf,
    required DateTime dataNascimento,
    required String email,
    required String telefone,
    required String senha,
  }) async {
    _setCarregando(true);
    try {
      final json = await _api.post(
        '/auth/cidadao/registrar',
        {
          'nomeCompleto': nomeCompleto,
          'cpf': cpf,
          'dataNascimento': dataNascimento.toIso8601String(),
          'email': email,
          'telefone': telefone,
          'senha': senha,
        },
        auth: false,
      );
      final token = json['token'] as String;
      await _storage.write(key: StorageKeys.authToken, value: token);
      _usuarioAtual = _comFotoAbsoluta(Usuario.fromJson(json['usuario']));
      idiomaChatDoUsuario = _usuarioAtual!.idiomaChat;
      LoggingService.instance.definirUsuario(_usuarioAtual!.id);
      LoggingService.instance.info('auth', 'Cadastro realizado com sucesso', {'email': email});
    } catch (e) {
      LoggingService.instance.aviso('auth', 'Falha no cadastro', {'email': email, 'erro': e.toString()});
      rethrow;
    } finally {
      _setCarregando(false);
    }
  }

  Future<void> atualizarPerfil({
    String? nomeCompleto,
    String? email,
    String? telefone,
    String? fotoUrl,
    String? tipoSanguineo,
    String? alergias,
    String? alergiasMedicamentos,
    String? doencas,
  }) async {
    if (_usuarioAtual == null) return;

    final json = await _api.put('/usuarios/me', {
      if (nomeCompleto != null) 'nomeCompleto': nomeCompleto,
      if (email != null) 'email': email,
      if (telefone != null) 'telefone': telefone,
      if (fotoUrl != null) 'fotoUrl': fotoUrl,
      if (tipoSanguineo != null) 'tipoSanguineo': tipoSanguineo,
      if (alergiasMedicamentos != null) 'alergiasMedicamentos': alergiasMedicamentos,
      if (alergias != null) 'alergias': alergias,
      if (doencas != null) 'doencas': doencas,
    });
    _usuarioAtual = _comFotoAbsoluta(Usuario.fromJson(json));
    LoggingService.instance.info('perfil', 'Perfil atualizado com sucesso');
    notifyListeners();
  }

  /// Atualiza a foto de perfil a partir de um arquivo capturado/escolhido
  /// localmente (câmera ou galeria). Envia o arquivo para
  /// POST /usuarios/me/foto (backend/src/controllers/usuarios.controller.js),
  /// que salva em backend/uploads/perfil e retorna a URL pública.
  Future<void> atualizarFotoPerfil(String caminhoLocal) async {
    if (_usuarioAtual == null) return;

    final resposta = await _api.uploadFile('/usuarios/me/foto', 'foto', caminhoLocal);
    if (resposta is Map<String, dynamic> && resposta['fotoUrl'] != null) {
      _usuarioAtual = _usuarioAtual!.copyWith(
        fotoUrl: AppConfig.resolverUrlArquivo(resposta['fotoUrl'] as String),
      );
      LoggingService.instance.info('perfil', 'Foto de perfil atualizada com sucesso');
      notifyListeners();
    }
  }

  Future<void> alterarSenha({required String senhaAtual, required String novaSenha}) async {
    try {
      await _api.put('/usuarios/me/senha', {
        'senhaAtual': senhaAtual,
        'novaSenha': novaSenha,
      });
      LoggingService.instance.info('perfil', 'Senha alterada com sucesso');
    } catch (e) {
      LoggingService.instance.aviso('perfil', 'Falha ao alterar senha', {'erro': e.toString()});
      rethrow;
    }
  }

  /// Solicita a recuperação de senha para o e-mail informado.
  Future<void> solicitarRecuperacaoSenha(String email) async {
    await _api.post('/auth/cidadao/esqueci-senha', {'email': email}, auth: false);
  }

  /// Conclui a recuperação com o código de 6 dígitos recebido por e-mail.
  Future<void> redefinirSenhaComCodigo({
    required String email,
    required String codigo,
    required String novaSenha,
  }) async {
    await _api.post(
      '/auth/cidadao/redefinir-senha',
      {'email': email, 'codigo': codigo, 'novaSenha': novaSenha},
      auth: false,
    );
  }

  /// Token de sessão salvo — usado para autenticar a conexão de
  /// tempo real (Socket.IO) do chat da ocorrência.
  Future<String?> obterToken() => _storage.read(key: StorageKeys.authToken);

  /// Rebusca o perfil para refletir mudanças feitas fora do app — hoje,
  /// a suspensão aplicada pela central (motivo e prazo de revisão).
  /// Idioma em que o cidadão quer conversar no chat. Fica salvo no
  /// servidor porque é ele que traduz as mensagens — inclusive as que
  /// chegam com o app fechado (ver backend/src/lib/traducao.js).
  Future<void> definirIdiomaDoChat(String idioma) async {
    final json = await _api.put('/usuarios/me', {'idiomaChat': idioma});
    _usuarioAtual = _comFotoAbsoluta(Usuario.fromJson(json));
    // O chat usa isto para escolher a versão certa das mensagens que
    // chegam por socket (ver models/mensagem.dart).
    idiomaChatDoUsuario = _usuarioAtual!.idiomaChat;
    notifyListeners();
  }

  Future<void> recarregarPerfil() async {
    try {
      final json = await _api.get('/usuarios/me');
      _usuarioAtual = _comFotoAbsoluta(Usuario.fromJson(json));
      idiomaChatDoUsuario = _usuarioAtual!.idiomaChat;
      notifyListeners();
    } catch (_) {
      // Sem conexão ou sessão inválida: mantém o que já está em memória.
    }
  }

  Future<void> logout() async {
    LoggingService.instance.info('auth', 'Logout realizado');
    await _storage.delete(key: StorageKeys.authToken);
    _usuarioAtual = null;
    LoggingService.instance.definirUsuario(null);
    notifyListeners();
  }

  /// Backend devolve caminhos relativos (ex.: "/uploads/perfil/foo.jpg")
  /// — converte para URL absoluta antes de guardar.
  Usuario _comFotoAbsoluta(Usuario u) {
    if (u.fotoUrl == null || u.fotoUrl!.isEmpty) return u;
    return u.copyWith(fotoUrl: AppConfig.resolverUrlArquivo(u.fotoUrl!));
  }

  void _setCarregando(bool valor) {
    _carregando = valor;
    notifyListeners();
  }
}
