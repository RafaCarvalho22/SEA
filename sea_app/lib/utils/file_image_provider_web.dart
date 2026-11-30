import 'package:flutter/material.dart';

/// No Flutter Web, o "caminho" retornado pela câmera/galeria (via
/// image_picker/camera) é, na verdade, uma blob: URL do navegador — que
/// pode ser carregada normalmente com [NetworkImage].
ImageProvider fileImageProvider(String path) => NetworkImage(path);
