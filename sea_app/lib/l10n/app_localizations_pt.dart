import '../services/settings_service.dart' show TextScaleOption;
import '../utils/constants.dart';
import 'app_localizations.dart';

/// Textos em português (Brasil) — idioma original do app.
class AppLocalizationsPt extends AppLocalizations {
  @override
  String get appTitle => 'SEA - Sistema de Emergência Acessível';
  @override
  String get appBrandSubtitle => 'Sistema de Emergência Acessível';
  @override
  String get cancel => 'Cancelar';
  @override
  String get save => 'Salvar';
  @override
  String get send => 'Enviar';
  @override
  String get retry => 'Tentar novamente';
  @override
  String get genericConnectionError =>
      'Não foi possível conectar ao servidor. Verifique sua conexão com a internet.';
  @override
  String get offlineBanner => '⚠️ Sem conexão com a internet.';
  @override
  String get offlineSemantics => 'Sem conexão com a internet';

  // ---- Login ----
  @override
  String get loginEmailOrCpfField => 'E-mail ou CPF';
  @override
  String get loginEmailOrCpfSemantics => 'Campo de e-mail ou CPF';
  @override
  String get loginPasswordField => 'Senha';
  @override
  String get loginPasswordSemantics => 'Campo de senha';
  @override
  String get loginShowPassword => 'Mostrar senha';
  @override
  String get loginHidePassword => 'Ocultar senha';
  @override
  String get loginButton => 'Entrar';
  @override
  String get loginForgotPassword => 'Esqueci minha senha';
  @override
  String get loginNoAccountYet => 'Ainda não tenho cadastro';
  @override
  String get loginCreateAccount => 'Criar conta';

  // ---- Cadastro ----
  @override
  String get registerTitle => 'Criar conta';
  @override
  String get fullNameField => 'Nome completo';
  @override
  String get cpfField => 'CPF';
  @override
  String get birthDateField => 'Data de nascimento';
  @override
  String get birthDateHint => 'DD/MM/AAAA';
  @override
  String get emailField => 'E-mail';
  @override
  String get phoneField => 'Telefone';
  @override
  String get passwordField => 'Senha';
  @override
  String get confirmPasswordField => 'Confirmar senha';

  // ---- Esqueci/alterar senha ----
  @override
  String get recoverPasswordTitle => 'Recuperar senha';
  @override
  String get recoverPasswordInstructions =>
      'Informe o e-mail cadastrado para receber as instruções de recuperação de senha.';
  @override
  String get recoverEmailSemantics => 'Campo de e-mail para recuperação de senha';
  @override
  String get sendInstructionsButton => 'Enviar instruções';
  @override
  String get emailSentTitle => 'E-mail enviado!';
  @override
  String emailSentMessage(String email) =>
      'Se houver uma conta cadastrada com o e-mail $email, você receberá um código de '
      '6 dígitos em instantes. O código vale por 30 minutos.';
  @override
  String get enterCodeButton => 'Já tenho o código';
  @override
  String get resetPasswordTitle => 'Redefinir senha';
  @override
  String get resetPasswordInstructions =>
      'Digite o código de 6 dígitos que enviamos por e-mail e escolha sua nova senha.';
  @override
  String get codeField => 'Código de 6 dígitos';
  @override
  String get codeRequired => 'Informe o código recebido por e-mail.';
  @override
  String get codeInvalidFormat => 'O código tem 6 dígitos.';
  @override
  String get newPasswordField => 'Nova senha';
  @override
  String get confirmNewPasswordField => 'Confirmar nova senha';
  @override
  String get resetPasswordButton => 'Redefinir senha';
  @override
  String get passwordResetSuccess => 'Senha redefinida. Faça login com a nova senha.';
  @override
  String get resendCodeButton => 'Enviar outro código';
  @override
  String get codeResent => 'Se o e-mail estiver cadastrado, enviamos um novo código.';
  @override
  String get backToLogin => 'Voltar para o login';
  @override
  String get showOriginalMessage => 'Traduzido — ver original';
  @override
  String get hideOriginalMessage => 'Traduzido — ocultar original';
  @override
  String get chatLanguageTitle => 'Idioma das mensagens';
  @override
  String get chatLanguageDescription => 'Idioma em que você conversa no chat. As mensagens do operador em outro idioma chegam traduzidas automaticamente, com o texto original disponível.';
  @override
  String get chatLanguageSaved => 'Idioma das mensagens atualizado.';
  @override
  String get chatLanguageError => 'Não foi possível salvar o idioma das mensagens.';
  @override
  String get changePasswordTitle => 'Alterar senha';
  @override
  String get currentPasswordField => 'Senha atual';
  @override
  String get saveNewPasswordButton => 'Salvar nova senha';
  @override
  String get passwordChangedSuccess => 'Senha alterada com sucesso.';
  @override
  String get changePasswordError => 'Não foi possível alterar a senha. Tente novamente.';

  // ---- Home ----
  @override
  String greeting(String nome) => 'Olá, $nome';
  @override
  String get howCanWeHelp => 'Como podemos ajudar?';
  @override
  String get requestAssistanceTitle => 'Solicitar atendimento';
  @override
  String get requestAssistanceSubtitle => 'Toque para registrar uma nova emergência';
  @override
  String get myOccurrences => 'Meus atendimentos';
  @override
  String get noOccurrencesYet => 'Você ainda não possui ocorrências.';
  @override
  String get viewFullHistory => 'Ver histórico completo';
  @override
  String get ongoingOccurrenceBanner => 'Você possui um atendimento em andamento.';
  @override
  String occurrenceCode(String codigo) => 'Ocorrência $codigo';
  @override
  String get continueAttendance => 'Continuar atendimento';
  @override
  String get hoaxWarningTitle => 'Trote é crime. ';
  @override
  String get hoaxWarningBody =>
      'Comunicar uma emergência falsa é crime previsto no Código Penal (art. 340), sujeito a '
      'detenção e multa. Use este serviço apenas para emergências reais.';
  @override
  String get hoaxWarningSemantics =>
      'Aviso: fazer trote com serviços de emergência é crime previsto no Código Penal, artigo '
      '340, sujeito a detenção e multa.';
  @override
  String get notificationsTooltip => 'Notificações';
  @override
  String get profileTooltip => 'Perfil';

  // ---- Solicitar atendimento ----
  @override
  String get whatEmergencyTypeQuestion => 'Qual tipo de emergência você precisa informar?';

  // ---- Confirmar ocorrência ----
  @override
  String get confirmOccurrenceTitle => 'Confirmar ocorrência';
  @override
  String get requestingAssistanceFor => 'Você está solicitando atendimento para:';
  @override
  String get whichSituationQuestion => 'Qual dessas situações mais se parece com a sua?';
  @override
  String get tapCategoryHelp =>
      'Toque em uma categoria para confirmar que é o serviço certo e preencher um modelo de '
      'descrição.';
  @override
  String get describeEmergencyLabel => 'Descreva a emergência ';
  @override
  String get quickMessagesButton => 'Mensagens rápidas';
  @override
  String get descriptionFieldSemantics => 'Campo de descrição da emergência, obrigatório';
  @override
  String get descriptionHint => 'Ex: princípio de incêndio na cozinha...';
  @override
  String get descriptionHelper => 'Obrigatório: conte o que está acontecendo.';
  @override
  String get photosLabel => 'Fotos do local (opcional)';
  @override
  String get takePhotoLabel => 'Tirar foto';
  @override
  String get locationLabel => 'Localização';
  @override
  String get obtainingLocation => 'Obtendo sua localização...';
  @override
  String get adjustLocationHint => 'Ajustar localização: rua ou CEP...';
  @override
  String get adjustLocationSemantics => 'Ajustar localização digitando o nome da rua ou o CEP';
  @override
  String get adjustOnMapButton => 'Ajustar no mapa';
  @override
  String get confirmOccurrenceButton => 'Confirmar ocorrência';
  @override
  String get describeBeforeConfirmSnackbar => 'Descreva a emergência antes de confirmar.';
  @override
  String get occurrenceRegisterFailed =>
      'Não foi possível registrar a ocorrência. Tente novamente.';
  @override
  String get occurrenceRegisteredPhotoFailed =>
      'Ocorrência registrada, mas uma das fotos não pôde ser enviada. Você pode tentar enviá-la novamente pelo chat.';
  @override
  String get locationAdjustedManually => 'Localização ajustada manualmente';
  @override
  String get approximateLocation => 'Localização aproximada';
  @override
  String get currentLocation => 'Localização atual';
  @override
  String get gettingStreetName => 'Obtendo nome da rua...';
  @override
  String get approximateLocationWarning =>
      'Não foi possível obter o GPS exato, então usamos uma estimativa baseada na sua conexão. '
      'Se souber o endereço exato, digite abaixo para ajustar.';
  @override
  String get mapPreviewSemantics =>
      'Mapa com o local da ocorrência. Toque para ajustar manualmente.';
  @override
  String get latitudeLabel => 'Latitude:';
  @override
  String get longitudeLabel => 'Longitude:';
  @override
  String get locationSentFallback => 'Localização enviada';
  @override
  String get takePhotoSemantics => 'Tirar foto do local, câmera frontal ou traseira';
  @override
  String get fillDescriptionHint => 'Preencha a descrição da emergência para confirmar.';
  @override
  String get backButton => 'Voltar';
  @override
  String get locationDetected => 'Localização detectada';
  @override
  String get locationLoadError => 'Não foi possível obter sua localização.';

  // ---- Mapa ----
  @override
  String get mapPickerTitle => 'Ajustar localização no mapa';
  @override
  String get mapPickerBackToInitial => 'Voltar para a posição inicial';
  @override
  String get mapPickerInstructions =>
      'Arraste o mapa até o pin ficar exatamente sobre o local da emergência.';
  @override
  String get mapPickerInitialLocationLegend => 'Local detectado automaticamente pelo app';
  @override
  String get useThisLocationButton => 'Usar esta localização';

  // ---- Mensagens rápidas ----
  @override
  String get quickMessagesTitle => 'Mensagens rápidas';
  @override
  List<String> get quickMessages => const [
        'Preciso de ajuda urgente.',
        'Estou em segurança, aguardando atendimento.',
        'Não consigo falar no momento.',
        'Preciso de atendimento médico.',
        'Há mais pessoas comigo no local.',
        'Minha localização está correta.',
        'Por favor, enviem uma equipe.',
        'Estou bem, foi um alarme falso.',
      ];
  @override
  String sendMessageSemantics(String mensagem) => 'Enviar mensagem: $mensagem';

  // ---- Câmera ----
  @override
  String get cameraTitle => 'Fotografar';
  @override
  String get switchCameraTooltip => 'Alternar câmera frontal/traseira';
  @override
  String get captureSemantics => 'Capturar foto';
  @override
  String get noCameraAvailable => 'Nenhuma câmera disponível neste dispositivo.';
  @override
  String get cameraAccessError => 'Não foi possível acessar a câmera. Verifique as permissões.';
  @override
  String get cameraStartError => 'Não foi possível iniciar a câmera selecionada.';
  @override
  String get captureFailedSnackbar => 'Falha ao capturar a foto. Tente novamente.';

  // ---- Atendimento / chat ----
  @override
  String occurrenceTitle(String codigo) => 'Ocorrência $codigo';
  @override
  String get loadingAttendance => 'Carregando atendimento...';
  @override
  String get occurrenceLoadError => 'Não foi possível carregar esta ocorrência.';
  @override
  String get occurrenceNotFound => 'Ocorrência não encontrada.';
  @override
  String operatorConnected(String nome) => 'Operador conectado: $nome';
  @override
  String get criticalityLabelSemantics => 'Grau de criticidade:';
  @override
  String get noMessagesYet => 'Nenhuma mensagem ainda.';
  @override
  String get attendanceFinishedTitle => 'Atendimento finalizado';
  @override
  String get attendanceFinishedBody => 'Esta ocorrência foi finalizada pelo operador.';
  @override
  String get sendMessageFailed => 'Falha no envio da mensagem. Tente novamente.';
  @override
  String get sendImageFailed => 'Falha no envio da imagem. Tente novamente.';
  @override
  String get sendImageGalleryFailed =>
      'Falha no envio da imagem. Verifique as permissões da galeria.';
  @override
  String get locationSentDefault => 'Localização enviada';
  @override
  String get locationSemantics => 'Localização da ocorrência';
  @override
  String get coordinatesCopied => 'Coordenadas copiadas.';
  @override
  String get attachImageTooltip => 'Anexar imagem';
  @override
  String get messageFieldHint => 'Digite sua mensagem...';
  @override
  String get messageFieldSemantics => 'Campo de mensagem para o operador';
  @override
  String get sendMessageTooltip => 'Enviar mensagem';
  @override
  String get operatorDefaultLabel => 'Operador';
  @override
  String get youLabel => 'Você';
  @override
  String messageSemantics(String autor, String texto, String horario) =>
      '$autor disse: $texto, às $horario';
  @override
  String get imageSentFallback => 'imagem enviada';
  @override
  String get imageSentSemantics => 'Imagem enviada. Toque para ampliar.';

  // ---- Perfil ----
  @override
  String get myProfileTitle => 'Meu perfil';
  @override
  String get nameLabel => 'Nome';
  @override
  String get cpfLabel => 'CPF';
  @override
  String get emailLabel => 'E-mail';
  @override
  String get phoneLabel => 'Telefone';
  @override
  String get birthDateLabel => 'Data de nascimento';
  @override
  String get medicalInfoTitle => 'Informações médicas';
  @override
  String get medicalInfoHelp =>
      'Opcional, mas ajuda muito a equipe de atendimento em uma emergência. Só é compartilhado '
      'com quem estiver cuidando do seu caso.';
  @override
  String get bloodTypeLabel => 'Tipo sanguíneo';
  @override
  String get allergiesLabel => 'Alergias';
  @override
  String get medicationAllergiesLabel => 'Alergias a medicamentos';
  @override
  String get diseasesLabel => 'Doenças';
  @override
  String get notInformed => 'Não informado';
  @override
  String get editDataButton => 'Editar dados';
  @override
  String get changePasswordButton => 'Alterar senha';
  @override
  String get settingsButton => 'Configurações';
  @override
  String get logoutButton => 'Sair';
  @override
  String get logoutConfirmTitle => 'Deseja realmente sair?';

  // ---- Editar perfil ----
  @override
  String get editProfileTitle => 'Editar dados';
  @override
  String get cpfNotEditable => 'CPF (não editável)';
  @override
  String get allergiesHint => 'Ex: poeira, picada de inseto...';
  @override
  String get medicationAllergiesHint => 'Ex: dipirona, penicilina...';
  @override
  String get diseasesHint => 'Ex: diabetes, hipertensão...';
  @override
  String get bloodTypeNotInformedHint => 'Não informado';
  @override
  String get saveChangesButton => 'Salvar alterações';
  @override
  String get saveChangesError => 'Não foi possível salvar. Verifique sua conexão com a internet.';

  // ---- Configurações ----
  @override
  String get settingsTitle => 'Configurações';
  @override
  String get takePhotoOption => 'Tirar foto';
  @override
  String get chooseFromGalleryOption => 'Escolher da galeria';
  @override
  String get changeProfilePhoto => 'Alterar foto de perfil';
  @override
  String get galleryAccessError => 'Não foi possível acessar a galeria.';
  @override
  String get profilePhotoUpdated => 'Foto de perfil atualizada.';
  @override
  String get profilePhotoUpdateError => 'Não foi possível atualizar a foto. Tente novamente.';
  @override
  String get appLanguageDialogTitle => 'Idioma do aplicativo';
  @override
  String languageNotAvailable(String idioma) => '$idioma ainda não está disponível.';
  @override
  String get textSizeDialogTitle => 'Tamanho do texto';
  @override
  String get helpAndFeedbackTitle => 'Ajuda e feedback';
  @override
  String get helpAndFeedbackDescription => 'Encontrou um problema ou tem uma sugestão? Conte pra gente:';
  @override
  String get feedbackHint => 'Descreva aqui...';
  @override
  String get feedbackSent => 'Obrigado pelo feedback!';
  @override
  String get inviteFriendsMessage =>
      'Baixe o SEA - Sistema de Emergência Acessível: um jeito rápido e acessível de pedir '
      'ajuda em uma emergência. https://app.sea-app.me/baixar';
  @override
  String get inviteCopied => 'Convite copiado! Cole onde quiser compartilhar.';
  @override
  String get appearanceSection => 'Aparência';
  @override
  String get darkThemeLabel => 'Tema escuro';
  @override
  String get on => 'Ativado';
  @override
  String get off => 'Desativado';
  @override
  String get accessibilitySection => 'Acessibilidade';
  @override
  String get textSizeLabel => 'Tamanho do texto';
  @override
  String get highContrastLabel => 'Alto contraste';
  @override
  String get highContrastDescription => 'Aumenta o contraste de cores na tela';
  @override
  String get notificationsSection => 'Notificações';
  @override
  String get appNotificationsLabel => 'Notificações do app';
  @override
  String get notificationsOnDescription => 'Você será avisado sobre atualizações da sua ocorrência';
  @override
  String get generalSection => 'Geral';
  @override
  String get languageLabel => 'Idioma';
  @override
  String get helpAndFeedbackLabel => 'Ajuda e feedback';
  @override
  String get inviteFriendsLabel => 'Convidar amigos';
  @override
  String get aboutSection => 'Sobre';
  @override
  String get appVersionLabel => 'Versão do aplicativo';

  // ---- Notificações ----
  @override
  String get notificationsTitle => 'Notificações';
  @override
  String get noNotificationsYet => 'Você não possui notificações.';
  @override
  String get markAllAsRead => 'Marcar todas como lidas';
  @override
  String get allNotificationsMarkedRead => 'Todas as notificações foram marcadas como lidas.';
  @override
  String get markAllAsReadFailed =>
      'Não foi possível marcar as notificações como lidas. Tente novamente.';
  @override
  String get readLabel => 'Lida';
  @override
  String get unreadLabel => 'Não lida';

  // ---- Histórico ----
  @override
  String get historyTitle => 'Histórico';
  @override
  String get ongoingTab => 'Em andamento';
  @override
  String get finishedTab => 'Finalizadas';
  @override
  String get noOngoingOccurrences => 'Nenhuma ocorrência em andamento.';
  @override
  String get noFinishedOccurrences => 'Nenhuma ocorrência finalizada.';

  // ---- Dados de emergência ----
  @override
  String tipoEmergenciaTitulo(TipoEmergencia tipo) => tipo.titulo;
  @override
  String tipoEmergenciaDescricao(TipoEmergencia tipo) => tipo.descricao;
  @override
  String categoriaTitulo(String tituloPt) => tituloPt;
  @override
  String categoriaDescricao(String descricaoPt) => descricaoPt;
  @override
  String statusOcorrenciaTitulo(StatusOcorrencia status) => status.titulo;
  @override
  String grauCriticidadeRotulo(GrauCriticidade grau) => grau.rotulo;
  @override
  String textScaleOptionLabel(TextScaleOption opcao) {
    switch (opcao) {
      case TextScaleOption.padrao:
        return 'Padrão';
      case TextScaleOption.grande:
        return 'Grande';
      case TextScaleOption.muitoGrande:
        return 'Muito grande';
    }
  }

  // ---- Validação ----
  @override
  String fieldRequired(String campo) => '$campo é obrigatório.';
  @override
  String get emailRequired => 'E-mail é obrigatório.';
  @override
  String get emailInvalid => 'Informe um e-mail válido.';
  @override
  String get cpfRequired => 'CPF é obrigatório.';
  @override
  String get cpfInvalid => 'CPF inválido.';
  @override
  String get passwordRequired => 'Senha é obrigatória.';
  @override
  String get passwordTooShort => 'A senha deve ter no mínimo 6 caracteres.';
  @override
  String get confirmPasswordRequired => 'Confirme sua senha.';
  @override
  String get passwordsDontMatch => 'As senhas não coincidem.';
  @override
  String get phoneRequired => 'Telefone é obrigatório.';
  @override
  String get phoneInvalid => 'Informe um telefone válido com DDD.';
  @override
  String get birthDateRequired => 'Data de nascimento é obrigatória.';
  @override
  String get birthDateFormatInvalid => 'Use o formato DD/MM/AAAA.';
}
