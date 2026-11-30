import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart' as latlong;
import '../l10n/app_localizations.dart';
import '../theme/app_theme.dart';

/// Tela de mapa interativo para o cidadão ajustar manualmente a
/// localização — usa tiles do OpenStreetMap (o mesmo mapa de base do
/// Leaflet).
///
/// Padrão de uso: o pin fica sempre fixo no centro da tela, e é o mapa
/// que se move por baixo dele conforme o usuário arrasta — o mesmo
/// padrão usado por apps de localização como Uber/iFood. Isso evita
/// depender de conversões de coordenadas de tela para marcador
/// arrastável, mais simples e confiável.
///
/// Retorna as coordenadas escolhidas via `Navigator.pop(LatLng)`, ou
/// `null` se o usuário cancelar.
class MapPickerScreen extends StatefulWidget {
  final double latitudeInicial;
  final double longitudeInicial;

  const MapPickerScreen({
    super.key,
    required this.latitudeInicial,
    required this.longitudeInicial,
  });

  @override
  State<MapPickerScreen> createState() => _MapPickerScreenState();
}

class _MapPickerScreenState extends State<MapPickerScreen> {
  late latlong.LatLng _centro;
  final _mapController = MapController();

  @override
  void initState() {
    super.initState();
    _centro = latlong.LatLng(widget.latitudeInicial, widget.longitudeInicial);
  }

  void _recentralizar() {
    _mapController.move(
      latlong.LatLng(widget.latitudeInicial, widget.longitudeInicial),
      17,
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(
        title: Text(t.mapPickerTitle),
        actions: [
          IconButton(
            icon: const Icon(Icons.my_location),
            tooltip: t.mapPickerBackToInitial,
            onPressed: _recentralizar,
          ),
        ],
      ),
      body: Column(
        children: [
          Container(
            width: double.infinity,
            color: context.colors.background,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.touch_app_outlined, size: 18, color: context.colors.primaryDark),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        t.mapPickerInstructions,
                        style: TextStyle(fontSize: 12, color: context.colors.textSecondary),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Container(
                      width: 12,
                      height: 12,
                      decoration: BoxDecoration(color: context.colors.primary, shape: BoxShape.circle),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        t.mapPickerInitialLocationLegend,
                        style: TextStyle(fontSize: 12, color: context.colors.textSecondary),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: Stack(
              alignment: Alignment.center,
              children: [
                FlutterMap(
                  mapController: _mapController,
                  options: MapOptions(
                    initialCenter: _centro,
                    initialZoom: 17,
                    onPositionChanged: (camera, hasGesture) {
                      setState(() => _centro = camera.center);
                    },
                  ),
                  children: [
                    TileLayer(
                      urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                      userAgentPackageName: 'br.com.sea.sea_app',
                    ),
                    // Marca fixa mostrando onde o app detectou a
                    // localização automaticamente (GPS/IP) ao abrir esta
                    // tela — fica parada no lugar mesmo quando o usuário
                    // arrasta o mapa, para servir de referência enquanto
                    // ele ajusta o pin principal (que acompanha o centro).
                    MarkerLayer(
                      markers: [
                        Marker(
                          point: latlong.LatLng(widget.latitudeInicial, widget.longitudeInicial),
                          width: 28,
                          height: 28,
                          alignment: Alignment.center,
                          child: Semantics(
                            label: t.mapPickerInitialLocationLegend,
                            child: Container(
                              decoration: BoxDecoration(
                                color: context.colors.primary,
                                shape: BoxShape.circle,
                                border: Border.all(color: Colors.white, width: 2),
                                boxShadow: [
                                  BoxShadow(
                                    color: Colors.black.withValues(alpha: 0.3),
                                    blurRadius: 4,
                                  ),
                                ],
                              ),
                              child: const Icon(Icons.my_location, size: 14, color: Colors.white),
                            ),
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
                // O pin fica sempre fixo visualmente no centro da tela —
                // deslocado para baixo, para a PONTA do ícone (não o meio)
                // apontar para o ponto exato selecionado.
                IgnorePointer(
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: 40),
                    child: Icon(
                      Icons.location_on,
                      size: 44,
                      color: context.colors.emergency,
                      shadows: [
                        Shadow(color: Colors.black.withValues(alpha: 0.35), blurRadius: 6),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: context.colors.surface,
              boxShadow: [
                BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 8, offset: const Offset(0, -2)),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  '${_centro.latitude.toStringAsFixed(6)}, ${_centro.longitude.toStringAsFixed(6)}',
                  style: TextStyle(color: context.colors.textSecondary, fontSize: 13),
                ),
                const SizedBox(height: 12),
                ElevatedButton(
                  onPressed: () => Navigator.of(context).pop(_centro),
                  child: Text(t.useThisLocationButton),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
