import 'package:flutter/material.dart';

/// Fallback para plataformas sem dart:io nem dart:html (não deve ocorrer
/// nas plataformas suportadas pelo Flutter: Android, iOS, Windows, macOS,
/// Linux e Web).
ImageProvider fileImageProvider(String path) {
  return NetworkImage(path);
}