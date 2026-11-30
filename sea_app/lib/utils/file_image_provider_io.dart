import 'dart:io';
import 'package:flutter/material.dart';

/// Em mobile/desktop, o caminho retornado pela câmera/galeria é um caminho
/// real no sistema de arquivos, então usamos [FileImage].
ImageProvider fileImageProvider(String path) => FileImage(File(path));
