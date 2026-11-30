import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart' as latlong;
import 'package:provider/provider.dart';
import '../l10n/app_localizations.dart';
import '../models/ocorrencia.dart';
import '../services/auth_service.dart';
import '../services/location_service.dart';
import '../services/message_service.dart';
import '../services/occurrence_service.dart';
import '../theme/app_theme.dart';
import '../routes/app_routes.dart';
import '../utils/constants.dart';
import '../utils/file_image_provider.dart';
import '../widgets/state_views.dart';
import 'camera_screen.dart';
import 'map_picker_screen.dart';
import 'quick_message_screen.dart';

class OccurrenceConfirmScreen extends StatefulWidget {
  final TipoEmergencia tipo;
  const OccurrenceConfirmScreen({super.key, required this.tipo});

  @override
  State<OccurrenceConfirmScreen> createState() => _OccurrenceConfirmScreenState();
}

class _OccurrenceConfirmScreenState extends State<OccurrenceConfirmScreen> {
  final _locationService = LocationService();
  final _descricaoCtrl = TextEditingController();
  final _enderecoCtrl = TextEditingController();
  final List<String> _fotos = [];
  Position? _posicao;
  bool _carregandoLocalizacao = true;
  bool _confirmando = false;
  String? _erroLocalizacao;

  // ---- Nome da rua (geocodificação reversa) ----
  // Exibido no lugar da latitude/longitude sempre que a posição vem do
  // GPS ou do IP (quando o cidadão digita/escolhe um endereço manualmente,
  // já usamos o texto do próprio endereço escolhido).
  String? _enderecoReverso;
  bool _buscandoEnderecoReverso = false;
  int _buscaEnderecoReversoId = 0;

  // ---- Ajuste manual de localização por nome da rua ----
  Timer? _debounceEndereco;
  List<EnderecoSugestao> _sugestoesEndereco = [];
  bool _buscandoEndereco = false;
  String? _enderecoSelecionado;

  /// Fica `true` assim que o cidadão escolhe a localização manualmente
  /// (endereço digitado ou pin no mapa) — impede que a detecção
  /// automática (GPS/IP), que pode ainda estar rodando em segundo plano,
  /// sobrescreva essa escolha quando finalmente terminar.
  bool _localizacaoManual = false;

  // ---- Categoria do chamado (por tipo de emergência) ----
  CategoriaChamado? _categoriaSelecionada;

  void _selecionarCategoria(CategoriaChamado categoria) {
    setState(() {
      // Tocar de novo na mesma categoria desmarca (permite escrever livre).
      if (_categoriaSelecionada == categoria) {
        _categoriaSelecionada = null;
        return;
      }
      _categoriaSelecionada = categoria;
      _descricaoCtrl.text = AppLocalizations.of(context).categoriaDescricao(categoria.exemploDescricao);
      _descricaoCtrl.selection = TextSelection.collapsed(offset: _descricaoCtrl.text.length);
    });
  }

  @override
  void initState() {
    super.initState();
    _obterLocalizacao();
    // Reconstrói a tela a cada tecla digitada, para habilitar/desabilitar
    // o botão de confirmar conforme a descrição (agora obrigatória) é
    // preenchida ou apagada.
    _descricaoCtrl.addListener(_onDescricaoChanged);
  }

  void _onDescricaoChanged() => setState(() {});

  @override
  void dispose() {
    _descricaoCtrl.removeListener(_onDescricaoChanged);
    _descricaoCtrl.dispose();
    _enderecoCtrl.dispose();
    _debounceEndereco?.cancel();
    super.dispose();
  }

  /// Chamado a cada tecla digitada no campo de endereço; aguarda uma
  /// pequena pausa (debounce) antes de consultar, para não disparar uma
  /// busca a cada letra.
  void _onEnderecoDigitado(String texto) {
    _debounceEndereco?.cancel();
    if (texto.trim().length < 3) {
      setState(() => _sugestoesEndereco = []);
      return;
    }
    _debounceEndereco = Timer(const Duration(milliseconds: 600), () async {
      setState(() => _buscandoEndereco = true);
      try {
        final resultados = await _locationService.buscarEnderecos(texto);
        if (!mounted) return;
        setState(() => _sugestoesEndereco = resultados);
      } catch (_) {
        if (!mounted) return;
        setState(() => _sugestoesEndereco = []);
      } finally {
        if (mounted) setState(() => _buscandoEndereco = false);
      }
    });
  }

  /// Usa o endereço escolhido para substituir a localização detectada
  /// automaticamente (GPS/IP) pela posição exata do endereço digitado.
  void _selecionarEndereco(EnderecoSugestao sugestao) {
    FocusScope.of(context).unfocus();
    setState(() {
      _localizacaoManual = true;
      _carregandoLocalizacao = false;
      _posicao = Position(
        latitude: sugestao.latitude,
        longitude: sugestao.longitude,
        timestamp: DateTime.now(),
        // accuracy baixa: o endereço foi escolhido manualmente pelo
        // cidadão, então é tão (ou mais) confiável quanto o GPS.
        accuracy: 10,
        altitude: 0,
        altitudeAccuracy: 0,
        heading: 0,
        headingAccuracy: 0,
        speed: 0,
        speedAccuracy: 0,
      );
      _enderecoSelecionado = sugestao.descricao;
      _erroLocalizacao = null;
      _sugestoesEndereco = [];
      _enderecoCtrl.clear();
      // O próprio endereço escolhido já será exibido; descarta qualquer
      // busca de geocodificação reversa pendente/anterior.
      _enderecoReverso = null;
      _buscandoEnderecoReverso = false;
      _buscaEnderecoReversoId++;
    });
  }

  /// Abre o mapa (OpenStreetMap) para o cidadão marcar manualmente o local
  /// exato com um pin — substitui a localização atual (GPS/IP/endereço
  /// digitado) pela posição escolhida no mapa.
  Future<void> _abrirMapa() async {
    // Se ainda não há uma posição (GPS/IP falharam), abre o mapa centrado
    // num ponto padrão para o usuário mesmo assim conseguir marcar o local.
    final latitudeInicial = _posicao?.latitude ?? -12.9714;
    final longitudeInicial = _posicao?.longitude ?? -38.5014;

    final pin = await Navigator.of(context).push<latlong.LatLng>(
      MaterialPageRoute(
        builder: (_) => MapPickerScreen(
          latitudeInicial: latitudeInicial,
          longitudeInicial: longitudeInicial,
        ),
      ),
    );
    if (pin == null) return;
    setState(() {
      _localizacaoManual = true;
      _carregandoLocalizacao = false;
      _posicao = Position(
        latitude: pin.latitude,
        longitude: pin.longitude,
        timestamp: DateTime.now(),
        // accuracy baixa: o local foi marcado manualmente no mapa pelo
        // próprio cidadão, então é tão confiável quanto o GPS (ou mais).
        accuracy: 5,
        altitude: 0,
        altitudeAccuracy: 0,
        heading: 0,
        headingAccuracy: 0,
        speed: 0,
        speedAccuracy: 0,
      );
      // O endereço em texto (se houver) pode não corresponder mais ao
      // novo pin, então limpamos para não exibir informação desatualizada.
      _enderecoSelecionado = null;
      _erroLocalizacao = null;
    });
    // Busca o nome da rua do novo pin marcado no mapa.
    _atualizarEnderecoReverso(_posicao!);
  }

  Future<void> _obterLocalizacao() async {
    setState(() {
      _carregandoLocalizacao = true;
      _erroLocalizacao = null;
    });
    try {
      final posicao = await _locationService.obterLocalizacaoAtual();
      if (!mounted) return;
      // Enquanto a detecção automática rodava, o cidadão pode já ter
      // escolhido a localização manualmente (endereço digitado ou pin no
      // mapa) — nesse caso, a escolha dele tem prioridade e não deve ser
      // sobrescrita pelo resultado tardio do GPS/IP.
      if (_localizacaoManual) return;
      setState(() => _posicao = posicao);
      _atualizarEnderecoReverso(posicao);
    } on LocationException catch (e) {
      if (!mounted || _localizacaoManual) return;
      setState(() => _erroLocalizacao = e.message);
    } catch (_) {
      if (!mounted || _localizacaoManual) return;
      setState(() => _erroLocalizacao = AppLocalizations.of(context).locationLoadError);
    } finally {
      if (mounted) setState(() => _carregandoLocalizacao = false);
    }
  }

  /// Busca o nome da rua correspondente à posição atual (GPS/IP/pin no
  /// mapa) para exibir no lugar da latitude/longitude.
  ///
  /// Usa um identificador de requisição incremental para descartar
  /// respostas antigas caso a posição mude de novo antes da busca
  /// anterior terminar (ex.: usuário arrasta o mapa várias vezes rápido).
  Future<void> _atualizarEnderecoReverso(Position posicao) async {
    final idBusca = ++_buscaEnderecoReversoId;
    setState(() {
      _buscandoEnderecoReverso = true;
      _enderecoReverso = null;
    });
    final endereco = await _locationService.buscarEnderecoReverso(
      posicao.latitude,
      posicao.longitude,
    );
    if (!mounted || idBusca != _buscaEnderecoReversoId) return;
    setState(() {
      _enderecoReverso = endereco;
      _buscandoEnderecoReverso = false;
    });
  }

  /// Abre a tela de mensagens rápidas para ajudar a descrever a emergência
  /// sem precisar digitar — a frase escolhida é inserida no campo de texto.
  Future<void> _abrirMensagensRapidas() async {
    final mensagem = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const QuickMessageScreen()),
    );
    if (mensagem == null || !mounted) return;
    final textoAtual = _descricaoCtrl.text;
    _descricaoCtrl.text = textoAtual.isEmpty ? mensagem : '$textoAtual $mensagem';
    _descricaoCtrl.selection = TextSelection.collapsed(offset: _descricaoCtrl.text.length);
  }

  /// Abre a câmera (com alternância frontal/traseira) para fotografar o
  /// local ou a situação da emergência, como evidência anexada ao registro.
  Future<void> _tirarFoto() async {
    final caminho = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const CameraScreen()),
    );
    if (caminho == null || !mounted) return;
    setState(() => _fotos.add(caminho));
  }

  void _removerFoto(int indice) {
    setState(() => _fotos.removeAt(indice));
  }

  Future<void> _confirmar() async {
    if (_posicao == null) return;
    final t = AppLocalizations.of(context);
    final descricao = _descricaoCtrl.text.trim();
    if (descricao.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.describeBeforeConfirmSnackbar)),
      );
      return;
    }
    setState(() => _confirmando = true);
    final usuario = context.read<AuthService>().usuarioAtual;
    final occurrenceService = context.read<OccurrenceService>();
    final messageService = context.read<MessageService>();
    Ocorrencia? ocorrencia;
    try {
      // Etapa 1: criar a ocorrência em si (sem imagens). Só um erro aqui
      // significa que a ocorrência realmente não foi criada.
      ocorrencia = await occurrenceService.criarOcorrencia(
        tipo: widget.tipo,
        latitude: _posicao!.latitude,
        longitude: _posicao!.longitude,
        // Prioriza o endereço escolhido manualmente pelo cidadão; na
        // falta dele, usa o nome da rua obtido por geocodificação
        // reversa (GPS/IP/pin no mapa), para o operador já ver o
        // endereço em vez de só coordenadas.
        enderecoAproximado: _enderecoSelecionado ?? _enderecoReverso,
        descricao: descricao,
        categoriaChamado: _categoriaSelecionada?.titulo,
        grauCriticidade: _categoriaSelecionada?.grau,
        usuarioId: usuario?.id ?? 0,
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.occurrenceRegisterFailed)),
      );
      if (mounted) setState(() => _confirmando = false);
      return;
    }

    // A partir daqui a ocorrência JÁ FOI criada com sucesso. Falhas ao
    // enviar a descrição/fotos para o chat não podem mais ser tratadas
    // como "a ocorrência não foi registrada" — o cidadão já pediu
    // socorro e isso precisa continuar visível, mesmo que uma foto
    // falhe no envio (ex.: sem internet naquele instante).
    var fotoComFalha = false;
    try {
      // A descrição informada pelo cidadão vira a primeira mensagem do
      // chat, como se ele já tivesse "contado" o que houve ao abrir a
      // conversa com o operador.
      if (descricao.isNotEmpty) {
        await messageService.enviarTexto(ocorrencia.id, descricao);
      }
    } catch (e) {
      // ignore: avoid_print
      print('[confirmar] falha ao enviar texto da ocorrência ${ocorrencia.id}: $e');
      // Segue o fluxo: a ocorrência já existe, o operador já pode vê-la.
    }
    // As fotos tiradas/anexadas durante a descrição também entram no
    // chat (em vez de um upload silencioso), para o operador já vê-las
    // na conversa assim que assumir o atendimento.
    for (final foto in _fotos) {
      try {
        await messageService.enviarImagem(ocorrencia.id, foto);
      } catch (e) {
        // ignore: avoid_print
        print('[confirmar] falha ao enviar foto "$foto" da ocorrência ${ocorrencia.id}: $e');
        fotoComFalha = true;
      }
    }

    if (!mounted) return;
    if (fotoComFalha) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.occurrenceRegisteredPhotoFailed)),
      );
    }
    Navigator.of(context).pushReplacementNamed(AppRoutes.occurrence, arguments: ocorrencia.id);
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(t.confirmOccurrenceTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(t.requestingAssistanceFor),
              const SizedBox(height: 8),
              Row(
                children: [
                  Text(widget.tipo.emoji, style: const TextStyle(fontSize: 32)),
                  const SizedBox(width: 10),
                  Text(
                    t.tipoEmergenciaTitulo(widget.tipo),
                    style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
                  ),
                ],
              ),
              const SizedBox(height: 24),

              // ---- Categoria do chamado ----
              // Ajuda o cidadão a confirmar que escolheu o serviço certo,
              // e preenche automaticamente um modelo de descrição.
              if (widget.tipo.categorias.isNotEmpty) ...[
                Text(
                  t.whichSituationQuestion,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 4),
                Text(
                  t.tapCategoryHelp,
                  style: TextStyle(color: context.colors.textSecondary, fontSize: 13),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: widget.tipo.categorias.map((categoria) {
                    final selecionada = _categoriaSelecionada == categoria;
                    return ChoiceChip(
                      label: Text(t.categoriaTitulo(categoria.titulo)),
                      selected: selecionada,
                      onSelected: (_) => _selecionarCategoria(categoria),
                      selectedColor: AppTheme.colorForTipo(widget.tipo).withValues(alpha: 0.18),
                      labelStyle: TextStyle(
                        color: selecionada
                            ? AppTheme.colorForTipo(widget.tipo)
                            : context.colors.textPrimary,
                        fontWeight: selecionada ? FontWeight.w700 : FontWeight.normal,
                      ),
                      side: BorderSide(
                        color: selecionada
                            ? AppTheme.colorForTipo(widget.tipo)
                            : context.colors.border,
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 24),
              ],

              // ---- Descrição da emergência ----
              Row(
                children: [
                  Expanded(
                    child: Text.rich(
                      TextSpan(
                        text: t.describeEmergencyLabel,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                        children: [
                          TextSpan(
                            text: '*',
                            style: TextStyle(color: context.colors.emergency, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                  ),
                  TextButton.icon(
                    onPressed: _abrirMensagensRapidas,
                    icon: const Icon(Icons.flash_on, size: 20),
                    label: Text(t.quickMessagesButton),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Semantics(
                label: t.descriptionFieldSemantics,
                child: TextField(
                  controller: _descricaoCtrl,
                  minLines: 2,
                  maxLines: 5,
                  decoration: InputDecoration(
                    hintText: t.descriptionHint,
                    helperText: t.descriptionHelper,
                  ),
                ),
              ),
              const SizedBox(height: 20),

              // ---- Fotos de evidência ----
              Text(t.photosLabel, style: const TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              SizedBox(
                height: 96,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    for (int i = 0; i < _fotos.length; i++)
                      Padding(
                        padding: const EdgeInsets.only(right: 10),
                        child: Stack(
                          children: [
                            ClipRRect(
                              borderRadius: BorderRadius.circular(12),
                              child: Image(
                                image: fileImageProvider(_fotos[i]),
                                width: 96,
                                height: 96,
                                fit: BoxFit.cover,
                              ),
                            ),
                            Positioned(
                              top: 2,
                              right: 2,
                              child: GestureDetector(
                                onTap: () => _removerFoto(i),
                                child: Container(
                                  decoration: const BoxDecoration(
                                    color: Colors.black54,
                                    shape: BoxShape.circle,
                                  ),
                                  padding: const EdgeInsets.all(2),
                                  child: const Icon(Icons.close, size: 16, color: Colors.white),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    Semantics(
                      button: true,
                      label: t.takePhotoSemantics,
                      child: InkWell(
                        onTap: _tirarFoto,
                        borderRadius: BorderRadius.circular(12),
                        child: Container(
                          width: 96,
                          height: 96,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: context.colors.border),
                          ),
                          alignment: Alignment.center,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.camera_alt_outlined, color: context.colors.primaryDark),
                              const SizedBox(height: 4),
                              Text(t.takePhotoLabel, style: const TextStyle(fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              // ---- Localização ----
              Text(t.locationLabel, style: const TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              _carregandoLocalizacao
                  ? Padding(
                      padding: const EdgeInsets.symmetric(vertical: 20),
                      child: LoadingView(mensagem: t.obtainingLocation),
                    )
                  : _erroLocalizacao != null
                      ? _ErroLocalizacao(
                          mensagem: _erroLocalizacao!,
                          onTentarNovamente: _obterLocalizacao,
                        )
                      : _LocalizacaoDetectada(
                          posicao: _posicao!,
                          enderecoManual: _enderecoSelecionado,
                          enderecoReverso: _enderecoReverso,
                          buscandoEndereco: _buscandoEnderecoReverso,
                          onTocarMapa: _abrirMapa,
                        ),
              const SizedBox(height: 12),

              // ---- Ajuste manual por nome da rua ou CEP ----
              Semantics(
                label: t.adjustLocationSemantics,
                child: TextField(
                  controller: _enderecoCtrl,
                  onChanged: _onEnderecoDigitado,
                  keyboardType: TextInputType.text,
                  decoration: InputDecoration(
                    hintText: t.adjustLocationHint,
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _buscandoEndereco
                        ? const Padding(
                            padding: EdgeInsets.all(12),
                            child: SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            ),
                          )
                        : null,
                  ),
                ),
              ),
              if (_sugestoesEndereco.isNotEmpty)
                Container(
                  margin: const EdgeInsets.only(top: 4),
                  constraints: const BoxConstraints(maxHeight: 220),
                  decoration: BoxDecoration(
                    color: context.colors.surface,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: context.colors.border),
                  ),
                  child: ListView.separated(
                    shrinkWrap: true,
                    padding: EdgeInsets.zero,
                    itemCount: _sugestoesEndereco.length,
                    separatorBuilder: (_, __) => const Divider(height: 1),
                    itemBuilder: (_, i) {
                      final sugestao = _sugestoesEndereco[i];
                      return ListTile(
                        dense: true,
                        leading: Icon(Icons.place_outlined, color: context.colors.primaryDark),
                        title: Text(sugestao.descricao, style: const TextStyle(fontSize: 13)),
                        onTap: () => _selecionarEndereco(sugestao),
                      );
                    },
                  ),
                ),

              const SizedBox(height: 10),
              OutlinedButton.icon(
                onPressed: _abrirMapa,
                icon: const Icon(Icons.map_outlined),
                label: Text(t.adjustOnMapButton),
              ),

              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: (_posicao != null &&
                        !_confirmando &&
                        _descricaoCtrl.text.trim().isNotEmpty)
                    ? _confirmar
                    : null,
                child: _confirmando
                    ? const SizedBox(
                        height: 22,
                        width: 22,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                      )
                    : Text(t.confirmOccurrenceButton),
              ),
              if (_posicao != null &&
                  !_confirmando &&
                  _descricaoCtrl.text.trim().isEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    t.fillDescriptionHint,
                    textAlign: TextAlign.center,
                    style: TextStyle(color: context.colors.emergency, fontSize: 13),
                  ),
                ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => Navigator.of(context).pop(),
                child: Text(t.backButton),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Erro específico de localização — usa um ícone de "localização
/// desativada" (não o ícone genérico de "sem conexão"), já que o problema
/// aqui costuma ser permissão/serviço de localização, não internet.
class _ErroLocalizacao extends StatelessWidget {
  final String mensagem;
  final VoidCallback? onTentarNovamente;

  const _ErroLocalizacao({required this.mensagem, this.onTentarNovamente});

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Semantics(
      liveRegion: true,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.location_off_outlined, size: 44, color: context.colors.emergency),
            const SizedBox(height: 12),
            Text(
              mensagem,
              textAlign: TextAlign.center,
              style: TextStyle(color: context.colors.textPrimary, fontSize: 14, height: 1.4),
            ),
            if (onTentarNovamente != null) ...[
              const SizedBox(height: 20),
              OutlinedButton(
                onPressed: onTentarNovamente,
                child: Text(t.retry),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _LocalizacaoDetectada extends StatelessWidget {
  final Position posicao;
  final String? enderecoManual;

  /// Nome da rua/endereço obtido por geocodificação reversa a partir das
  /// coordenadas (GPS, IP ou pin no mapa) — usado quando não há um
  /// endereço escolhido manualmente pelo cidadão.
  final String? enderecoReverso;

  /// `true` enquanto a geocodificação reversa está em andamento.
  final bool buscandoEndereco;

  /// Chamado quando o cidadão toca no mapa de prévia — abre a tela cheia
  /// de ajuste manual (mesmo fluxo do botão "Ajustar no mapa").
  final VoidCallback? onTocarMapa;

  const _LocalizacaoDetectada({
    required this.posicao,
    this.enderecoManual,
    this.enderecoReverso,
    this.buscandoEndereco = false,
    this.onTocarMapa,
  });

  bool get _aproximada => posicao.accuracy >= LocationService.distanciaAproximadaMinima;

  /// Texto do endereço a exibir, na ordem de prioridade: endereço
  /// escolhido manualmente > endereço obtido por geocodificação reversa.
  /// Se nenhum estiver disponível (ainda buscando, ou a busca falhou),
  /// retorna `null` e a tela cai de volta para latitude/longitude.
  String? get _enderecoParaExibir => enderecoManual ?? enderecoReverso;

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    final centro = latlong.LatLng(posicao.latitude, posicao.longitude);
    final endereco = _enderecoParaExibir;
    final tituloLocalizacao = enderecoManual != null
        ? t.locationAdjustedManually
        : (_aproximada ? t.approximateLocation : t.currentLocation);

    return Semantics(
      label: '${_aproximada ? t.approximateLocation : t.locationDetected}. '
          '${endereco ?? "${t.latitudeLabel} ${posicao.latitude.toStringAsFixed(5)}, ${t.longitudeLabel} ${posicao.longitude.toStringAsFixed(5)}"}',
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: context.colors.surface,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: context.colors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.location_on, color: context.colors.primaryDark),
                const SizedBox(width: 8),
                Text(
                  tituloLocalizacao,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ],
            ),
            if (endereco != null) ...[
              const SizedBox(height: 8),
              Text(endereco, style: const TextStyle(fontSize: 13)),
            ] else if (buscandoEndereco) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  const SizedBox(
                    width: 12,
                    height: 12,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    t.gettingStreetName,
                    style: TextStyle(color: context.colors.textSecondary, fontSize: 13),
                  ),
                ],
              ),
            ],
            if (_aproximada) ...[
              const SizedBox(height: 8),
              Text(
                t.approximateLocationWarning,
                style: TextStyle(color: context.colors.warning, fontSize: 13),
              ),
            ],
            const SizedBox(height: 12),

            // ---- Prévia do mapa ----
            // Mostra visualmente onde a ocorrência será registrada, em vez
            // de só as coordenadas em texto. Tocar no mapa abre a tela
            // cheia de ajuste (mesmo destino do botão "Ajustar no mapa").
            Semantics(
              button: onTocarMapa != null,
              label: t.mapPreviewSemantics,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: SizedBox(
                  height: 160,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      IgnorePointer(
                        child: FlutterMap(
                          // Sem key, o FlutterMap manteria o mesmo estado
                          // interno entre reconstruções e ignoraria um novo
                          // `initialCenter` (que só vale na criação). Com a
                          // key variando pela coordenada, o widget é
                          // recriado — e a prévia acompanha a localização
                          // sempre que ela mudar (endereço/CEP digitado,
                          // GPS atualizado, ou volta da tela de mapa cheia).
                          key: ValueKey('${centro.latitude}_${centro.longitude}'),
                          options: MapOptions(
                            initialCenter: centro,
                            initialZoom: 16,
                            interactionOptions: const InteractionOptions(
                              flags: InteractiveFlag.none,
                            ),
                          ),
                          children: [
                            TileLayer(
                              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                              userAgentPackageName: 'br.com.sea.sea_app',
                            ),
                            MarkerLayer(
                              markers: [
                                Marker(
                                  point: centro,
                                  width: 40,
                                  height: 40,
                                  alignment: Alignment.topCenter,
                                  child: Icon(
                                    Icons.location_on,
                                    size: 36,
                                    color: context.colors.emergency,
                                    shadows: [
                                      Shadow(
                                        color: Colors.black.withValues(alpha: 0.35),
                                        blurRadius: 6,
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            // Atribuição obrigatória ao usar tiles do OpenStreetMap.
                            const RichAttributionWidget(
                              attributions: [
                                TextSourceAttribution('© OpenStreetMap contributors'),
                              ],
                            ),
                          ],
                        ),
                      ),
                      if (onTocarMapa != null)
                        Positioned.fill(
                          child: Material(
                            color: Colors.transparent,
                            child: InkWell(
                              onTap: onTocarMapa,
                              child: const SizedBox.expand(),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),

            // Coordenadas só aparecem quando ainda não temos um nome de
            // rua para mostrar (endereço manual, ou geocodificação
            // reversa em andamento/sem resultado) — evita duplicar a
            // informação na tela quando o endereço já está visível acima.
            if (endereco == null) ...[
              Text(t.latitudeLabel, style: TextStyle(color: context.colors.textSecondary)),
              Text(posicao.latitude.toStringAsFixed(5)),
              const SizedBox(height: 8),
              Text(t.longitudeLabel, style: TextStyle(color: context.colors.textSecondary)),
              Text(posicao.longitude.toStringAsFixed(5)),
            ],
          ],
        ),
      ),
    );
  }
}
