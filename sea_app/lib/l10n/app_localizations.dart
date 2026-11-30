import 'package:flutter/foundation.dart' show SynchronousFuture;
import 'package:flutter/material.dart';
import '../services/settings_service.dart' show AppLanguage, TextScaleOption;
import '../utils/constants.dart';
import 'app_localizations_en.dart';
import 'app_localizations_pt.dart';

/// Traduções de todo o texto exibido ao cidadão no app.
///
/// Escrita à mão (sem `flutter gen-l10n`/arquivos .arb) para não depender
/// de rodar geração de código — basta implementar uma nova subclasse
/// (ver [AppLocalizationsPt] e [AppLocalizationsEn]) para adicionar um
/// idioma novo, e registrá-la em [AppLocalizations.delegate] e em
/// [AppLocalizations.supportedLocales].
abstract class AppLocalizations {
  static AppLocalizations of(BuildContext context) {
    final localizations = Localizations.of<AppLocalizations>(context, AppLocalizations);
    assert(localizations != null, 'AppLocalizations não encontrado no contexto.');
    return localizations!;
  }

  static const supportedLocales = [Locale('pt', 'BR'), Locale('en', 'US')];

  static const LocalizationsDelegate<AppLocalizations> delegate = _AppLocalizationsDelegate();

  /// Converte a preferência de idioma salva (ver [AppLanguage]) na
  /// `Locale` correspondente. Devolve `null` para idiomas ainda não
  /// traduzidos (ver [AppLanguageX.disponivel]) — nesse caso o app cai de
  /// volta para a `Locale` do sistema operacional.
  static Locale? localeParaIdioma(AppLanguage idioma) {
    switch (idioma) {
      case AppLanguage.ptBR:
        return const Locale('pt', 'BR');
      case AppLanguage.enUS:
        return const Locale('en', 'US');
      case AppLanguage.esES:
        return null;
    }
  }

  // ---------------------------------------------------------------------
  // Geral
  // ---------------------------------------------------------------------
  String get appTitle;
  String get appBrandSubtitle;
  String get cancel;
  String get save;
  String get send;
  String get retry;
  String get genericConnectionError;
  String get offlineBanner;
  String get offlineSemantics;

  // ---------------------------------------------------------------------
  // Login
  // ---------------------------------------------------------------------
  String get loginEmailOrCpfField;
  String get loginEmailOrCpfSemantics;
  String get loginPasswordField;
  String get loginPasswordSemantics;
  String get loginShowPassword;
  String get loginHidePassword;
  String get loginButton;
  String get loginForgotPassword;
  String get loginNoAccountYet;
  String get loginCreateAccount;

  // ---------------------------------------------------------------------
  // Cadastro (registro)
  // ---------------------------------------------------------------------
  String get registerTitle;
  String get fullNameField;
  String get cpfField;
  String get birthDateField;
  String get birthDateHint;
  String get emailField;
  String get phoneField;
  String get passwordField;
  String get confirmPasswordField;

  // ---------------------------------------------------------------------
  // Esqueci/alterar senha
  // ---------------------------------------------------------------------
  String get recoverPasswordTitle;
  String get recoverPasswordInstructions;
  String get recoverEmailSemantics;
  String get sendInstructionsButton;
  String get emailSentTitle;
  String emailSentMessage(String email);
  String get backToLogin;
  String get showOriginalMessage;
  String get hideOriginalMessage;
  String get chatLanguageTitle;
  String get chatLanguageDescription;
  String get chatLanguageSaved;
  String get chatLanguageError;
  String get enterCodeButton;
  String get resetPasswordTitle;
  String get resetPasswordInstructions;
  String get codeField;
  String get codeRequired;
  String get codeInvalidFormat;
  String get newPasswordField;
  String get confirmNewPasswordField;
  String get resetPasswordButton;
  String get passwordResetSuccess;
  String get resendCodeButton;
  String get codeResent;
  String get changePasswordTitle;
  String get currentPasswordField;
  String get saveNewPasswordButton;
  String get passwordChangedSuccess;
  String get changePasswordError;

  // ---------------------------------------------------------------------
  // Home
  // ---------------------------------------------------------------------
  String greeting(String nome);
  String get howCanWeHelp;
  String get requestAssistanceTitle;
  String get requestAssistanceSubtitle;
  String get myOccurrences;
  String get noOccurrencesYet;
  String get viewFullHistory;
  String get ongoingOccurrenceBanner;
  String occurrenceCode(String codigo);
  String get continueAttendance;
  String get hoaxWarningTitle;
  String get hoaxWarningBody;
  String get hoaxWarningSemantics;
  String get notificationsTooltip;
  String get profileTooltip;

  // ---------------------------------------------------------------------
  // Solicitar atendimento (escolha do tipo)
  // ---------------------------------------------------------------------
  String get whatEmergencyTypeQuestion;

  // ---------------------------------------------------------------------
  // Confirmar ocorrência
  // ---------------------------------------------------------------------
  String get confirmOccurrenceTitle;
  String get requestingAssistanceFor;
  String get whichSituationQuestion;
  String get tapCategoryHelp;
  String get describeEmergencyLabel;
  String get quickMessagesButton;
  String get descriptionFieldSemantics;
  String get descriptionHint;
  String get descriptionHelper;
  String get photosLabel;
  String get takePhotoLabel;
  String get locationLabel;
  String get obtainingLocation;
  String get adjustLocationHint;
  String get adjustLocationSemantics;
  String get adjustOnMapButton;
  String get confirmOccurrenceButton;
  String get describeBeforeConfirmSnackbar;
  String get occurrenceRegisterFailed;
  String get occurrenceRegisteredPhotoFailed;
  String get locationAdjustedManually;
  String get approximateLocation;
  String get currentLocation;
  String get gettingStreetName;
  String get approximateLocationWarning;
  String get mapPreviewSemantics;
  String get latitudeLabel;
  String get longitudeLabel;
  String get locationSentFallback;
  String get takePhotoSemantics;
  String get fillDescriptionHint;
  String get backButton;
  String get locationDetected;
  String get locationLoadError;

  // ---------------------------------------------------------------------
  // Mapa (ajuste manual)
  // ---------------------------------------------------------------------
  String get mapPickerTitle;
  String get mapPickerBackToInitial;
  String get mapPickerInstructions;
  String get mapPickerInitialLocationLegend;
  String get useThisLocationButton;

  // ---------------------------------------------------------------------
  // Mensagens rápidas
  // ---------------------------------------------------------------------
  String get quickMessagesTitle;
  List<String> get quickMessages;
  String sendMessageSemantics(String mensagem);

  // ---------------------------------------------------------------------
  // Câmera
  // ---------------------------------------------------------------------
  String get cameraTitle;
  String get switchCameraTooltip;
  String get captureSemantics;
  String get noCameraAvailable;
  String get cameraAccessError;
  String get cameraStartError;
  String get captureFailedSnackbar;

  // ---------------------------------------------------------------------
  // Atendimento / chat da ocorrência
  // ---------------------------------------------------------------------
  String occurrenceTitle(String codigo);
  String get loadingAttendance;
  String get occurrenceLoadError;
  String get occurrenceNotFound;
  String operatorConnected(String nome);
  String get criticalityLabelSemantics;
  String get noMessagesYet;
  String get attendanceFinishedTitle;
  String get attendanceFinishedBody;
  String get sendMessageFailed;
  String get sendImageFailed;
  String get sendImageGalleryFailed;
  String get locationSentDefault;
  String get locationSemantics;
  String get coordinatesCopied;
  String get attachImageTooltip;
  String get messageFieldHint;
  String get messageFieldSemantics;
  String get sendMessageTooltip;
  String get operatorDefaultLabel;
  String get youLabel;
  String messageSemantics(String autor, String texto, String horario);
  String get imageSentFallback;
  String get imageSentSemantics;

  // ---------------------------------------------------------------------
  // Perfil
  // ---------------------------------------------------------------------
  String get myProfileTitle;
  String get nameLabel;
  String get cpfLabel;
  String get emailLabel;
  String get phoneLabel;
  String get birthDateLabel;
  String get medicalInfoTitle;
  String get medicalInfoHelp;
  String get bloodTypeLabel;
  String get allergiesLabel;
  String get medicationAllergiesLabel;
  String get diseasesLabel;
  String get notInformed;
  String get editDataButton;
  String get changePasswordButton;
  String get settingsButton;
  String get logoutButton;
  String get logoutConfirmTitle;

  // ---------------------------------------------------------------------
  // Editar perfil
  // ---------------------------------------------------------------------
  String get editProfileTitle;
  String get cpfNotEditable;
  String get allergiesHint;
  String get medicationAllergiesHint;
  String get diseasesHint;
  String get bloodTypeNotInformedHint;
  String get saveChangesButton;
  String get saveChangesError;

  // ---------------------------------------------------------------------
  // Configurações
  // ---------------------------------------------------------------------
  String get settingsTitle;
  String get takePhotoOption;
  String get chooseFromGalleryOption;
  String get changeProfilePhoto;
  String get galleryAccessError;
  String get profilePhotoUpdated;
  String get profilePhotoUpdateError;
  String get appLanguageDialogTitle;
  String languageNotAvailable(String idioma);
  String get textSizeDialogTitle;
  String get helpAndFeedbackTitle;
  String get helpAndFeedbackDescription;
  String get feedbackHint;
  String get feedbackSent;
  String get inviteFriendsMessage;
  String get inviteCopied;
  String get appearanceSection;
  String get darkThemeLabel;
  String get on;
  String get off;
  String get accessibilitySection;
  String get textSizeLabel;
  String get highContrastLabel;
  String get highContrastDescription;
  String get notificationsSection;
  String get appNotificationsLabel;
  String get notificationsOnDescription;
  String get generalSection;
  String get languageLabel;
  String get helpAndFeedbackLabel;
  String get inviteFriendsLabel;
  String get aboutSection;
  String get appVersionLabel;

  // ---------------------------------------------------------------------
  // Notificações
  // ---------------------------------------------------------------------
  String get notificationsTitle;
  String get noNotificationsYet;
  String get markAllAsRead;
  String get allNotificationsMarkedRead;
  String get markAllAsReadFailed;
  String get readLabel;
  String get unreadLabel;

  // ---------------------------------------------------------------------
  // Histórico
  // ---------------------------------------------------------------------
  String get historyTitle;
  String get ongoingTab;
  String get finishedTab;
  String get noOngoingOccurrences;
  String get noFinishedOccurrences;

  // ---------------------------------------------------------------------
  // Dados de emergência (tipos, categorias, status, criticidade)
  // ---------------------------------------------------------------------
  String tipoEmergenciaTitulo(TipoEmergencia tipo);
  String tipoEmergenciaDescricao(TipoEmergencia tipo);
  String categoriaTitulo(String tituloPt);
  String categoriaDescricao(String descricaoPt);
  String statusOcorrenciaTitulo(StatusOcorrencia status);
  String grauCriticidadeRotulo(GrauCriticidade grau);
  String textScaleOptionLabel(TextScaleOption opcao);

  // ---------------------------------------------------------------------
  // Validação de formulários
  // ---------------------------------------------------------------------
  String fieldRequired(String campo);
  String get emailRequired;
  String get emailInvalid;
  String get cpfRequired;
  String get cpfInvalid;
  String get passwordRequired;
  String get passwordTooShort;
  String get confirmPasswordRequired;
  String get passwordsDontMatch;
  String get phoneRequired;
  String get phoneInvalid;
  String get birthDateRequired;
  String get birthDateFormatInvalid;
}

class _AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  bool isSupported(Locale locale) =>
      AppLocalizations.supportedLocales.any((l) => l.languageCode == locale.languageCode);

  @override
  Future<AppLocalizations> load(Locale locale) {
    switch (locale.languageCode) {
      case 'en':
        return SynchronousFuture(AppLocalizationsEn());
      default:
        return SynchronousFuture(AppLocalizationsPt());
    }
  }

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}
