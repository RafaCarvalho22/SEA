import '../services/settings_service.dart' show TextScaleOption;
import '../utils/constants.dart';
import 'app_localizations.dart';

/// English (US) texts.
class AppLocalizationsEn extends AppLocalizations {
  @override
  String get appTitle => 'SEA - Accessible Emergency System';
  @override
  String get appBrandSubtitle => 'Accessible Emergency System';
  @override
  String get cancel => 'Cancel';
  @override
  String get save => 'Save';
  @override
  String get send => 'Send';
  @override
  String get retry => 'Try again';
  @override
  String get genericConnectionError =>
      'Could not connect to the server. Check your internet connection.';
  @override
  String get offlineBanner => '⚠️ No internet connection.';
  @override
  String get offlineSemantics => 'No internet connection';

  // ---- Login ----
  @override
  String get loginEmailOrCpfField => 'Email or CPF';
  @override
  String get loginEmailOrCpfSemantics => 'Email or CPF field';
  @override
  String get loginPasswordField => 'Password';
  @override
  String get loginPasswordSemantics => 'Password field';
  @override
  String get loginShowPassword => 'Show password';
  @override
  String get loginHidePassword => 'Hide password';
  @override
  String get loginButton => 'Log in';
  @override
  String get loginForgotPassword => 'Forgot my password';
  @override
  String get loginNoAccountYet => "I don't have an account yet";
  @override
  String get loginCreateAccount => 'Create account';

  // ---- Register ----
  @override
  String get registerTitle => 'Create account';
  @override
  String get fullNameField => 'Full name';
  @override
  String get cpfField => 'CPF';
  @override
  String get birthDateField => 'Date of birth';
  @override
  String get birthDateHint => 'DD/MM/YYYY';
  @override
  String get emailField => 'Email';
  @override
  String get phoneField => 'Phone';
  @override
  String get passwordField => 'Password';
  @override
  String get confirmPasswordField => 'Confirm password';

  // ---- Forgot/change password ----
  @override
  String get recoverPasswordTitle => 'Recover password';
  @override
  String get recoverPasswordInstructions =>
      'Enter your registered email to receive password recovery instructions.';
  @override
  String get recoverEmailSemantics => 'Email field for password recovery';
  @override
  String get sendInstructionsButton => 'Send instructions';
  @override
  String get emailSentTitle => 'Email sent!';
  @override
  String emailSentMessage(String email) =>
      'If there is an account registered with the email $email, you will receive instructions '
      'to reset your password shortly.';
  @override
  String get enterCodeButton => 'I already have the code';
  @override
  String get resetPasswordTitle => 'Reset password';
  @override
  String get resetPasswordInstructions =>
      'Enter the 6-digit code we emailed you and choose your new password.';
  @override
  String get codeField => '6-digit code';
  @override
  String get codeRequired => 'Enter the code sent to your email.';
  @override
  String get codeInvalidFormat => 'The code has 6 digits.';
  @override
  String get newPasswordField => 'New password';
  @override
  String get confirmNewPasswordField => 'Confirm new password';
  @override
  String get resetPasswordButton => 'Reset password';
  @override
  String get passwordResetSuccess => 'Password reset. Sign in with your new password.';
  @override
  String get resendCodeButton => 'Send another code';
  @override
  String get codeResent => 'If the email is registered, we sent a new code.';
  @override
  String get backToLogin => 'Back to login';
  @override
  String get showOriginalMessage => 'Translated — show original';
  @override
  String get hideOriginalMessage => 'Translated — hide original';
  @override
  String get chatLanguageTitle => 'Message language';
  @override
  String get chatLanguageDescription => 'The language you chat in. Operator messages in another language arrive translated automatically, with the original text available.';
  @override
  String get chatLanguageSaved => 'Message language updated.';
  @override
  String get chatLanguageError => 'Couldn\'t save the message language.';
  @override
  String get changePasswordTitle => 'Change password';
  @override
  String get currentPasswordField => 'Current password';
  @override
  String get saveNewPasswordButton => 'Save new password';
  @override
  String get passwordChangedSuccess => 'Password changed successfully.';
  @override
  String get changePasswordError => 'Could not change the password. Please try again.';

  // ---- Home ----
  @override
  String greeting(String nome) => 'Hello, $nome';
  @override
  String get howCanWeHelp => 'How can we help?';
  @override
  String get requestAssistanceTitle => 'Request assistance';
  @override
  String get requestAssistanceSubtitle => 'Tap to report a new emergency';
  @override
  String get myOccurrences => 'My requests';
  @override
  String get noOccurrencesYet => "You don't have any occurrences yet.";
  @override
  String get viewFullHistory => 'View full history';
  @override
  String get ongoingOccurrenceBanner => 'You have an ongoing request.';
  @override
  String occurrenceCode(String codigo) => 'Occurrence $codigo';
  @override
  String get continueAttendance => 'Continue request';
  @override
  String get hoaxWarningTitle => 'False alarms are a crime. ';
  @override
  String get hoaxWarningBody =>
      'Reporting a false emergency is a crime under the Brazilian Penal Code (art. 340), '
      'subject to detention and a fine. Use this service only for real emergencies.';
  @override
  String get hoaxWarningSemantics =>
      'Warning: making a false emergency call is a crime under the Brazilian Penal Code, '
      'article 340, subject to detention and a fine.';
  @override
  String get notificationsTooltip => 'Notifications';
  @override
  String get profileTooltip => 'Profile';

  // ---- Request assistance (type selection) ----
  @override
  String get whatEmergencyTypeQuestion => 'What type of emergency do you need to report?';

  // ---- Confirm occurrence ----
  @override
  String get confirmOccurrenceTitle => 'Confirm occurrence';
  @override
  String get requestingAssistanceFor => 'You are requesting assistance for:';
  @override
  String get whichSituationQuestion => 'Which of these situations is most like yours?';
  @override
  String get tapCategoryHelp =>
      'Tap a category to confirm it is the right service and fill in a description template.';
  @override
  String get describeEmergencyLabel => 'Describe the emergency ';
  @override
  String get quickMessagesButton => 'Quick messages';
  @override
  String get descriptionFieldSemantics => 'Emergency description field, required';
  @override
  String get descriptionHint => 'E.g.: fire starting in the kitchen...';
  @override
  String get descriptionHelper => 'Required: tell us what is happening.';
  @override
  String get photosLabel => 'Photos of the location (optional)';
  @override
  String get takePhotoLabel => 'Take photo';
  @override
  String get locationLabel => 'Location';
  @override
  String get obtainingLocation => 'Getting your location...';
  @override
  String get adjustLocationHint => 'Adjust location: street or zip code...';
  @override
  String get adjustLocationSemantics => 'Adjust location by typing the street name or the zip code';
  @override
  String get adjustOnMapButton => 'Adjust on map';
  @override
  String get confirmOccurrenceButton => 'Confirm occurrence';
  @override
  String get describeBeforeConfirmSnackbar => 'Describe the emergency before confirming.';
  @override
  String get occurrenceRegisterFailed => 'Could not register the occurrence. Please try again.';
  @override
  String get occurrenceRegisteredPhotoFailed =>
      'Occurrence registered, but one of the photos could not be sent. You can try sending it again from the chat.';
  @override
  String get locationAdjustedManually => 'Location manually adjusted';
  @override
  String get approximateLocation => 'Approximate location';
  @override
  String get currentLocation => 'Current location';
  @override
  String get gettingStreetName => 'Getting street name...';
  @override
  String get approximateLocationWarning =>
      "We couldn't get an exact GPS fix, so we used an estimate based on your connection. If "
      'you know the exact address, type it below to adjust it.';
  @override
  String get mapPreviewSemantics => 'Map with the occurrence location. Tap to adjust manually.';
  @override
  String get latitudeLabel => 'Latitude:';
  @override
  String get longitudeLabel => 'Longitude:';
  @override
  String get locationSentFallback => 'Location sent';
  @override
  String get takePhotoSemantics => 'Take a photo of the location, front or back camera';
  @override
  String get fillDescriptionHint => 'Fill in the emergency description to confirm.';
  @override
  String get backButton => 'Back';
  @override
  String get locationDetected => 'Location detected';
  @override
  String get locationLoadError => 'Could not get your location.';

  // ---- Map ----
  @override
  String get mapPickerTitle => 'Adjust location on the map';
  @override
  String get mapPickerBackToInitial => 'Back to the initial position';
  @override
  String get mapPickerInstructions => 'Drag the map until the pin is exactly over the emergency location.';
  @override
  String get mapPickerInitialLocationLegend => 'Location automatically detected by the app';
  @override
  String get useThisLocationButton => 'Use this location';

  // ---- Quick messages ----
  @override
  String get quickMessagesTitle => 'Quick messages';
  @override
  List<String> get quickMessages => const [
        'I need urgent help.',
        "I'm safe, waiting for assistance.",
        "I can't talk right now.",
        'I need medical assistance.',
        'There are more people with me here.',
        'My location is correct.',
        'Please send a team.',
        "I'm fine, it was a false alarm.",
      ];
  @override
  String sendMessageSemantics(String mensagem) => 'Send message: $mensagem';

  // ---- Camera ----
  @override
  String get cameraTitle => 'Take photo';
  @override
  String get switchCameraTooltip => 'Switch front/back camera';
  @override
  String get captureSemantics => 'Capture photo';
  @override
  String get noCameraAvailable => 'No camera available on this device.';
  @override
  String get cameraAccessError => 'Could not access the camera. Check the permissions.';
  @override
  String get cameraStartError => 'Could not start the selected camera.';
  @override
  String get captureFailedSnackbar => 'Failed to capture the photo. Please try again.';

  // ---- Attendance / chat ----
  @override
  String occurrenceTitle(String codigo) => 'Occurrence $codigo';
  @override
  String get loadingAttendance => 'Loading attendance...';
  @override
  String get occurrenceLoadError => 'Could not load this occurrence.';
  @override
  String get occurrenceNotFound => 'Occurrence not found.';
  @override
  String operatorConnected(String nome) => 'Operator connected: $nome';
  @override
  String get criticalityLabelSemantics => 'Criticality level:';
  @override
  String get noMessagesYet => 'No messages yet.';
  @override
  String get attendanceFinishedTitle => 'Attendance finished';
  @override
  String get attendanceFinishedBody => 'This occurrence was closed by the operator.';
  @override
  String get sendMessageFailed => 'Failed to send the message. Please try again.';
  @override
  String get sendImageFailed => 'Failed to send the image. Please try again.';
  @override
  String get sendImageGalleryFailed => 'Failed to send the image. Check the gallery permissions.';
  @override
  String get locationSentDefault => 'Location sent';
  @override
  String get locationSemantics => 'Occurrence location';
  @override
  String get coordinatesCopied => 'Coordinates copied.';
  @override
  String get attachImageTooltip => 'Attach image';
  @override
  String get messageFieldHint => 'Type your message...';
  @override
  String get messageFieldSemantics => 'Message field for the operator';
  @override
  String get sendMessageTooltip => 'Send message';
  @override
  String get operatorDefaultLabel => 'Operator';
  @override
  String get youLabel => 'You';
  @override
  String messageSemantics(String autor, String texto, String horario) =>
      '$autor said: $texto, at $horario';
  @override
  String get imageSentFallback => 'image sent';
  @override
  String get imageSentSemantics => 'Image sent. Tap to zoom in.';

  // ---- Profile ----
  @override
  String get myProfileTitle => 'My profile';
  @override
  String get nameLabel => 'Name';
  @override
  String get cpfLabel => 'CPF';
  @override
  String get emailLabel => 'Email';
  @override
  String get phoneLabel => 'Phone';
  @override
  String get birthDateLabel => 'Date of birth';
  @override
  String get medicalInfoTitle => 'Medical information';
  @override
  String get medicalInfoHelp =>
      'Optional, but it helps the response team a lot in an emergency. It is only shared with '
      'whoever is handling your case.';
  @override
  String get bloodTypeLabel => 'Blood type';
  @override
  String get allergiesLabel => 'Allergies';
  @override
  String get medicationAllergiesLabel => 'Medication allergies';
  @override
  String get diseasesLabel => 'Medical conditions';
  @override
  String get notInformed => 'Not informed';
  @override
  String get editDataButton => 'Edit data';
  @override
  String get changePasswordButton => 'Change password';
  @override
  String get settingsButton => 'Settings';
  @override
  String get logoutButton => 'Log out';
  @override
  String get logoutConfirmTitle => 'Are you sure you want to log out?';

  // ---- Edit profile ----
  @override
  String get editProfileTitle => 'Edit data';
  @override
  String get cpfNotEditable => 'CPF (not editable)';
  @override
  String get allergiesHint => 'E.g.: dust, insect bites...';
  @override
  String get medicationAllergiesHint => 'E.g.: aspirin, penicillin...';
  @override
  String get diseasesHint => 'E.g.: diabetes, hypertension...';
  @override
  String get bloodTypeNotInformedHint => 'Not informed';
  @override
  String get saveChangesButton => 'Save changes';
  @override
  String get saveChangesError => 'Could not save. Check your internet connection.';

  // ---- Settings ----
  @override
  String get settingsTitle => 'Settings';
  @override
  String get takePhotoOption => 'Take photo';
  @override
  String get chooseFromGalleryOption => 'Choose from gallery';
  @override
  String get changeProfilePhoto => 'Change profile photo';
  @override
  String get galleryAccessError => 'Could not access the gallery.';
  @override
  String get profilePhotoUpdated => 'Profile photo updated.';
  @override
  String get profilePhotoUpdateError => 'Could not update the photo. Please try again.';
  @override
  String get appLanguageDialogTitle => 'App language';
  @override
  String languageNotAvailable(String idioma) => '$idioma is not available yet.';
  @override
  String get textSizeDialogTitle => 'Text size';
  @override
  String get helpAndFeedbackTitle => 'Help and feedback';
  @override
  String get helpAndFeedbackDescription => 'Found a problem or have a suggestion? Let us know:';
  @override
  String get feedbackHint => 'Describe it here...';
  @override
  String get feedbackSent => 'Thanks for your feedback!';
  @override
  String get inviteFriendsMessage =>
      'Get SEA - Accessible Emergency System: a fast and accessible way to ask for help in an '
      'emergency. https://app.sea-app.me/baixar';
  @override
  String get inviteCopied => 'Invite copied! Paste it wherever you want to share it.';
  @override
  String get appearanceSection => 'Appearance';
  @override
  String get darkThemeLabel => 'Dark theme';
  @override
  String get on => 'On';
  @override
  String get off => 'Off';
  @override
  String get accessibilitySection => 'Accessibility';
  @override
  String get textSizeLabel => 'Text size';
  @override
  String get highContrastLabel => 'High contrast';
  @override
  String get highContrastDescription => 'Increases the color contrast on screen';
  @override
  String get notificationsSection => 'Notifications';
  @override
  String get appNotificationsLabel => 'App notifications';
  @override
  String get notificationsOnDescription => "You'll be notified about updates to your occurrence";
  @override
  String get generalSection => 'General';
  @override
  String get languageLabel => 'Language';
  @override
  String get helpAndFeedbackLabel => 'Help and feedback';
  @override
  String get inviteFriendsLabel => 'Invite friends';
  @override
  String get aboutSection => 'About';
  @override
  String get appVersionLabel => 'App version';

  // ---- Notifications ----
  @override
  String get notificationsTitle => 'Notifications';
  @override
  String get noNotificationsYet => "You don't have any notifications.";
  @override
  String get markAllAsRead => 'Mark all as read';
  @override
  String get allNotificationsMarkedRead => 'All notifications marked as read.';
  @override
  String get markAllAsReadFailed => "Couldn't mark notifications as read. Please try again.";
  @override
  String get readLabel => 'Read';
  @override
  String get unreadLabel => 'Unread';

  // ---- History ----
  @override
  String get historyTitle => 'History';
  @override
  String get ongoingTab => 'Ongoing';
  @override
  String get finishedTab => 'Finished';
  @override
  String get noOngoingOccurrences => 'No ongoing occurrences.';
  @override
  String get noFinishedOccurrences => 'No finished occurrences.';

  // ---- Emergency data ----
  @override
  String tipoEmergenciaTitulo(TipoEmergencia tipo) {
    switch (tipo) {
      case TipoEmergencia.policia:
        return 'Police';
      case TipoEmergencia.samu:
        return 'Emergency Medical Service';
      case TipoEmergencia.bombeiros:
        return 'Fire Department';
      case TipoEmergencia.defesaCivil:
        return 'Civil Defense';
      case TipoEmergencia.direitosHumanos:
        return 'Human Rights Department';
      case TipoEmergencia.delegaciaMulher:
        return "Women's Police Station";
      case TipoEmergencia.disqueDenuncia:
        return 'Anonymous Tip Line';
      case TipoEmergencia.policiaRodoviariaFederal:
        return 'Federal Highway Police';
      case TipoEmergencia.policiaFederal:
        return 'Federal Police';
      case TipoEmergencia.policiaCivil:
        return 'Civil Police';
      case TipoEmergencia.policiaRodoviariaEstadual:
        return 'State Highway Police';
      case TipoEmergencia.outro:
        return 'Other';
    }
  }

  @override
  String tipoEmergenciaDescricao(TipoEmergencia tipo) {
    switch (tipo) {
      case TipoEmergencia.policia:
        return 'Emergencies related to public safety.';
      case TipoEmergencia.samu:
        return 'Medical emergencies.';
      case TipoEmergencia.bombeiros:
        return 'Fires, accidents, rescues and other situations.';
      case TipoEmergencia.defesaCivil:
        return 'Situations related to risks and disasters.';
      case TipoEmergencia.direitosHumanos:
        return 'Human rights violations and situations of social vulnerability.';
      case TipoEmergencia.delegaciaMulher:
        return 'Domestic violence and crimes against women.';
      case TipoEmergencia.disqueDenuncia:
        return 'Anonymous reports of crimes and illegal activities.';
      case TipoEmergencia.policiaRodoviariaFederal:
        return 'Emergencies and accidents on federal highways.';
      case TipoEmergencia.policiaFederal:
        return 'Federal crimes, border control and immigration.';
      case TipoEmergencia.policiaCivil:
        return 'Crime investigation and filing a police report.';
      case TipoEmergencia.policiaRodoviariaEstadual:
        return 'Emergencies and accidents on state highways.';
      case TipoEmergencia.outro:
        return "When the situation doesn't fit the previous categories.";
    }
  }

  static const Map<String, String> _categoriaTitulos = {
    'Furto': 'Theft',
    'Roubo': 'Robbery',
    'Perturbação do sossego': 'Disturbing the peace',
    'Briga/agressão': 'Fight/assault',
    'Porte de arma': 'Person carrying a weapon',
    'Parada cardiorrespiratória': 'Cardiac arrest',
    'Acidente com vítima': 'Accident with injuries',
    'Mal súbito': 'Sudden illness',
    'Queda com fratura': 'Fall with suspected fracture',
    'Trabalho de parto': 'Labor / childbirth',
    'Incêndio': 'Fire',
    'Resgate/salvamento': 'Rescue',
    'Vazamento de gás': 'Gas leak',
    'Animal preso/em risco': 'Animal trapped/at risk',
    'Afogamento': 'Drowning',
    'Deslizamento de terra': 'Landslide',
    'Enchente/alagamento': 'Flooding',
    'Risco de desabamento': 'Risk of building collapse',
    'Árvore caída': 'Fallen tree',
    'Discriminação': 'Discrimination',
    'Trabalho análogo à escravidão': 'Slavery-like labor conditions',
    'Violação de direitos (idoso/PcD)': 'Rights violation (elderly/disabled)',
    'Xenofobia': 'Xenophobia',
    'Violência doméstica': 'Domestic violence',
    'Assédio': 'Harassment',
    'Ameaça': 'Threat',
    'Violência sexual': 'Sexual violence',
    'Tráfico de drogas': 'Drug trafficking',
    'Exploração sexual infantil': 'Child sexual exploitation',
    'Maus-tratos a animais': 'Animal abuse',
    'Corrupção': 'Corruption',
    'Acidente em rodovia federal': 'Accident on a federal highway',
    'Veículo parado na pista': 'Vehicle stopped on the road',
    'Fiscalização de carga': 'Cargo inspection',
    'Contrabando/descaminho': 'Smuggling',
    'Crime de fronteira': 'Border crime',
    'Falsificação de documentos': 'Document forgery',
    'Crime cibernético federal': 'Federal cybercrime',
    'Registrar boletim de ocorrência': 'File a police report',
    'Investigação de furto/roubo': 'Theft/robbery investigation follow-up',
    'Estelionato': 'Fraud',
    'Acidente em rodovia estadual': 'Accident on a state highway',
    'Veículo quebrado na pista': 'Broken-down vehicle on the road',
    'Fiscalização de trânsito': 'Traffic enforcement',
    'Situação não listada': 'Situation not listed',
    'Dúvidas / Informações': 'Questions / Information',
  };

  static const Map<String, String> _categoriaDescricoes = {
    'Furto: relatar um furto (sem uso de violência ou ameaça).':
        'Theft: report a theft (without violence or threats).',
    'Roubo: relatar um roubo (com uso de violência ou ameaça).':
        'Robbery: report a robbery (with violence or threats).',
    'Perturbação do sossego: som alto, briga de vizinhos ou barulho excessivo.':
        'Disturbing the peace: loud noise, neighbor disputes or excessive noise.',
    'Briga ou agressão física em andamento.': 'A fight or physical assault in progress.',
    'Pessoa armada ou ameaçando com arma.': 'A person armed or threatening with a weapon.',
    'Parada cardiorrespiratória: pessoa não responde e não respira.':
        "Cardiac arrest: the person is unresponsive and not breathing.",
    'Acidente de trânsito com pessoa ferida.': 'A traffic accident with an injured person.',
    'Mal súbito: desmaio, convulsão ou dificuldade repentina de respirar.':
        'Sudden illness: fainting, seizure or sudden difficulty breathing.',
    'Queda com suspeita de fratura ou lesão grave.':
        'A fall with a suspected fracture or serious injury.',
    'Trabalho de parto em andamento ou complicação na gravidez.':
        'Labor in progress or a pregnancy complication.',
    'Incêndio em andamento — descreva o local e o que está pegando fogo.':
        'A fire in progress — describe the location and what is burning.',
    'Pessoa presa, ferida ou precisando de resgate.':
        'A person trapped, injured, or in need of rescue.',
    'Vazamento de gás ou produto químico.': 'A gas or chemical leak.',
    'Animal preso ou em situação de risco.': 'An animal trapped or at risk.',
    'Afogamento em andamento ou pessoa em risco na água.':
        'A drowning in progress or a person at risk in the water.',
    'Deslizamento de terra ou risco de deslizamento.': 'A landslide or risk of landslide.',
    'Enchente ou alagamento afetando o local.': 'Flooding affecting the location.',
    'Estrutura com risco de desabamento.': 'A structure at risk of collapse.',
    'Árvore caída bloqueando via ou oferecendo risco.':
        'A fallen tree blocking a road or posing a risk.',
    'Situação de discriminação (racial, religiosa, de gênero, etc).':
        'A situation of discrimination (racial, religious, gender-based, etc).',
    'Suspeita de trabalho análogo à escravidão.': 'Suspected slavery-like labor conditions.',
    'Violação de direitos de pessoa idosa ou com deficiência.':
        'A rights violation against an elderly or disabled person.',
    'Situação de xenofobia ou intolerância.': 'A situation of xenophobia or intolerance.',
    'Violência doméstica em andamento ou recorrente.':
        'Domestic violence in progress or recurring.',
    'Assédio moral ou sexual.': 'Moral or sexual harassment.',
    'Ameaça sofrida por uma mulher.': 'A threat made against a woman.',
    'Relato de violência sexual.': 'A report of sexual violence.',
    'Denúncia anônima de tráfico de drogas.': 'An anonymous report of drug trafficking.',
    'Denúncia anônima de exploração sexual de crianças/adolescentes.':
        'An anonymous report of sexual exploitation of children/adolescents.',
    'Denúncia anônima de maus-tratos a animais.': 'An anonymous report of animal abuse.',
    'Denúncia anônima de corrupção ou desvio de recursos públicos.':
        'An anonymous report of corruption or misuse of public funds.',
    'Acidente de trânsito em rodovia federal.': 'A traffic accident on a federal highway.',
    'Veículo parado ou abandonado oferecendo risco na pista.':
        'A stopped or abandoned vehicle posing a risk on the road.',
    'Irregularidade em transporte de carga.': 'An irregularity in cargo transport.',
    'Suspeita de contrabando ou descaminho em rodovia federal.':
        'Suspected smuggling on a federal highway.',
    'Crime relacionado a fronteira, imigração ou tráfico internacional.':
        'A crime related to borders, immigration, or international trafficking.',
    'Suspeita de falsificação de documentos.': 'Suspected document forgery.',
    'Crime cibernético de competência federal.': 'A cybercrime under federal jurisdiction.',
    'Quero registrar um boletim de ocorrência.': 'I want to file a police report.',
    'Acompanhamento de investigação de furto ou roubo.':
        'Follow-up on a theft or robbery investigation.',
    'Golpe ou fraude (estelionato).': 'A scam or fraud.',
    'Relato de ameaça para investigação.': 'A report of a threat, for investigation.',
    'Acidente de trânsito em rodovia estadual.': 'A traffic accident on a state highway.',
    'Veículo quebrado ou parado oferecendo risco na pista.':
        'A broken-down or stopped vehicle posing a risk on the road.',
    'Irregularidade de trânsito em rodovia estadual.': 'A traffic irregularity on a state highway.',
    'Descreva abaixo a situação que não se encaixa nas categorias anteriores.':
        "Describe below the situation that doesn't fit the previous categories.",
    'Dúvidas ou informações: não é uma emergência em andamento, só preciso '
            'de uma informação sobre este serviço.':
        "Questions or information: not an emergency in progress, I just need information about "
            "this service.",
  };

  @override
  String categoriaTitulo(String tituloPt) => _categoriaTitulos[tituloPt] ?? tituloPt;

  @override
  String categoriaDescricao(String descricaoPt) => _categoriaDescricoes[descricaoPt] ?? descricaoPt;

  @override
  String statusOcorrenciaTitulo(StatusOcorrencia status) {
    switch (status) {
      case StatusOcorrencia.aguardando:
        return 'Waiting for an operator';
      case StatusOcorrencia.emAtendimento:
        return 'In progress';
      case StatusOcorrencia.finalizada:
        return 'Finished';
      case StatusOcorrencia.cancelada:
        return 'Canceled';
    }
  }

  @override
  String grauCriticidadeRotulo(GrauCriticidade grau) {
    switch (grau) {
      case GrauCriticidade.duvida:
        return 'Question';
      case GrauCriticidade.baixa:
        return 'Low criticality';
      case GrauCriticidade.media:
        return 'Medium criticality';
      case GrauCriticidade.alta:
        return 'High criticality';
    }
  }

  @override
  String textScaleOptionLabel(TextScaleOption opcao) {
    switch (opcao) {
      case TextScaleOption.padrao:
        return 'Default';
      case TextScaleOption.grande:
        return 'Large';
      case TextScaleOption.muitoGrande:
        return 'Very large';
    }
  }

  // ---- Validation ----
  @override
  String fieldRequired(String campo) => '$campo is required.';
  @override
  String get emailRequired => 'Email is required.';
  @override
  String get emailInvalid => 'Enter a valid email.';
  @override
  String get cpfRequired => 'CPF is required.';
  @override
  String get cpfInvalid => 'Invalid CPF.';
  @override
  String get passwordRequired => 'Password is required.';
  @override
  String get passwordTooShort => 'The password must have at least 6 characters.';
  @override
  String get confirmPasswordRequired => 'Confirm your password.';
  @override
  String get passwordsDontMatch => "Passwords don't match.";
  @override
  String get phoneRequired => 'Phone is required.';
  @override
  String get phoneInvalid => 'Enter a valid phone number with area code.';
  @override
  String get birthDateRequired => 'Date of birth is required.';
  @override
  String get birthDateFormatInvalid => 'Use the DD/MM/YYYY format.';
}
