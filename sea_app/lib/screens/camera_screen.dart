import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';
import '../theme/app_theme.dart';

/// Tela de câmera nativa, com botão para alternar entre câmera traseira e
/// frontal — útil tanto para fotografar o local da emergência (traseira)
/// quanto para registrar a própria pessoa/lesão quando necessário (frontal).
///
/// Retorna o caminho do arquivo capturado via `Navigator.pop(caminho)`,
/// ou `null` se o usuário cancelar.
class CameraScreen extends StatefulWidget {
  const CameraScreen({super.key});

  @override
  State<CameraScreen> createState() => _CameraScreenState();
}

class _CameraScreenState extends State<CameraScreen> {
  List<CameraDescription> _cameras = [];
  CameraController? _controller;
  int _indiceCameraAtual = 0;
  bool _inicializando = true;
  bool _capturando = false;
  String? _erro;

  @override
  void initState() {
    super.initState();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        _iniciar();
      }
    });
  }

  Future<void> _iniciar() async {
    final t = AppLocalizations.of(context);
    try {
      _cameras = await availableCameras();
      if (_cameras.isEmpty) {
        setState(() {
          _erro = t.noCameraAvailable;
          _inicializando = false;
        });
        return;
      }
      // Preferimos iniciar pela câmera traseira (fotografar o local),
      // com opção de alternar para a frontal em seguida.
      final indiceTraseira = _cameras.indexWhere(
        (c) => c.lensDirection == CameraLensDirection.back,
      );
      _indiceCameraAtual = indiceTraseira != -1 ? indiceTraseira : 0;
      await _abrirCamera(_indiceCameraAtual);
    } catch (_) {
      setState(() {
        _erro = t.cameraAccessError;
        _inicializando = false;
      });
    }
  }

  Future<void> _abrirCamera(int indice) async {
    final anterior = _controller;
    final t = AppLocalizations.of(context);
    setState(() => _inicializando = true);
    final novoController = CameraController(
      _cameras[indice],
      ResolutionPreset.high,
      enableAudio: false,
    );
    try {
      await novoController.initialize();
      await anterior?.dispose();
      if (!mounted) return;
      setState(() {
        _controller = novoController;
        _indiceCameraAtual = indice;
        _inicializando = false;
        _erro = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _erro = t.cameraStartError;
        _inicializando = false;
      });
    }
  }

  /// Alterna entre a câmera traseira e a frontal, quando houver mais de uma.
  Future<void> _alternarCamera() async {
    if (_cameras.length < 2) return;
    final proximoIndice = (_indiceCameraAtual + 1) % _cameras.length;
    await _abrirCamera(proximoIndice);
  }

  Future<void> _capturar() async {
    final controller = _controller;
    if (controller == null || !controller.value.isInitialized || _capturando) return;
    setState(() => _capturando = true);
    final t = AppLocalizations.of(context);
    try {
      final arquivo = await controller.takePicture();
      if (!mounted) return;
      Navigator.of(context).pop(arquivo.path);
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(t.captureFailedSnackbar)),
      );
      setState(() => _capturando = false);
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        title: Text(t.cameraTitle),
        actions: [
          if (_cameras.length > 1)
            IconButton(
              icon: const Icon(Icons.cameraswitch_outlined),
              tooltip: t.switchCameraTooltip,
              onPressed: _inicializando ? null : _alternarCamera,
            ),
        ],
      ),
      body: SafeArea(
        child: _erro != null
            ? Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    _erro!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: Colors.white),
                  ),
                ),
              )
            : _inicializando || _controller == null
                ? const Center(
                    child: CircularProgressIndicator(color: Colors.white),
                  )
                : Stack(
                    children: [
                      Positioned.fill(child: CameraPreview(_controller!)),
                      Positioned(
                        left: 0,
                        right: 0,
                        bottom: 28,
                        child: Center(
                          child: Semantics(
                            button: true,
                            label: t.captureSemantics,
                            child: GestureDetector(
                              onTap: _capturando ? null : _capturar,
                              child: Container(
                                width: 76,
                                height: 76,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: Colors.white,
                                  border: Border.all(color: context.colors.primary, width: 4),
                                ),
                                alignment: Alignment.center,
                                child: _capturando
                                    ? const SizedBox(
                                        width: 28,
                                        height: 28,
                                        child: CircularProgressIndicator(strokeWidth: 2.5),
                                      )
                                    : null,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
      ),
    );
  }
}
