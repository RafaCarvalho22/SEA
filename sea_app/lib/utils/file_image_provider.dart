import 'package:flutter/material.dart';

export 'file_image_provider_stub.dart'
    if (dart.library.io) 'file_image_provider_io.dart'
    if (dart.library.html) 'file_image_provider_web.dart';

// O `export` acima só disponibiliza `fileImageProvider` para quem importar
// este arquivo — não para o código aqui dentro. Por isso importamos a
// mesma implementação condicional também, para poder usá-la abaixo em
// [anyImageProvider].
import 'file_image_provider_stub.dart'
    if (dart.library.io) 'file_image_provider_io.dart'
    if (dart.library.html) 'file_image_provider_web.dart';

/// Assinatura implementada por cada versão específica de plataforma.
/// Ver file_image_provider_io.dart (mobile/desktop) e
/// file_image_provider_web.dart (Flutter Web).
typedef FileImageProviderBuilder = ImageProvider Function(String path);

/// Escolhe automaticamente entre [NetworkImage] (URLs http/https vindas do
/// backend) e [fileImageProvider] (arquivo local recém-capturado, antes do
/// upload) — útil para avatares e outras imagens que podem vir de ambas as
/// origens dependendo do momento.
ImageProvider anyImageProvider(String caminhoOuUrl) {
  if (caminhoOuUrl.startsWith('http://') || caminhoOuUrl.startsWith('https://')) {
    return NetworkImage(caminhoOuUrl);
  }
  return fileImageProvider(caminhoOuUrl);
}
