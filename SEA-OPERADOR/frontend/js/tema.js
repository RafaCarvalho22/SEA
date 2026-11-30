/* =========================================================
   tema.js
   Aplica o tema (claro/escuro) e as preferências de acessibilidade
   salvas no localStorage assim que a página carrega. Este arquivo é
   carregado logo no <head>, antes do <body>, para não piscar o tema
   errado por uma fração de segundo (FOUC).

   Também expõe o objeto global `Preferencias`, usado pela aba
   "Configurações" da tela de Perfil e pelo restante do app (ex.:
   notificacoes.js consulta obterNotificacoesAtivas()).
   ========================================================= */

(function aplicarPreferenciasSalvas() {
  const html = document.documentElement;
  html.dataset.tema = localStorage.getItem('sea_tema') || 'claro';
  html.dataset.fonte = localStorage.getItem('sea_fonte') || 'normal';
  html.dataset.contraste = localStorage.getItem('sea_contraste') || 'normal';
  html.dataset.reduzirMovimento = localStorage.getItem('sea_reduzir_movimento') === 'true' ? 'true' : 'false';
})();

const Preferencias = {
  obterTema: () => localStorage.getItem('sea_tema') || 'claro',
  definirTema(tema) {
    localStorage.setItem('sea_tema', tema);
    document.documentElement.dataset.tema = tema;
  },

  /** Níveis de tamanho da fonte, do menor para o maior. Os valores
   *  batem com :root[data-fonte="..."] em global.css. */
  NIVEIS_FONTE: ['pequena', 'normal', 'grande', 'muito-grande'],

  obterFonte() {
    const salva = localStorage.getItem('sea_fonte');
    return this.NIVEIS_FONTE.includes(salva) ? salva : 'normal';
  },
  definirFonte(fonte) {
    if (!this.NIVEIS_FONTE.includes(fonte)) fonte = 'normal';
    localStorage.setItem('sea_fonte', fonte);
    document.documentElement.dataset.fonte = fonte;
  },
  /** Sobe (+1) ou desce (-1) um nível; para nas pontas. Retorna o nível novo. */
  ajustarFonte(passo) {
    const indice = this.NIVEIS_FONTE.indexOf(this.obterFonte());
    const novo = Math.min(Math.max(indice + passo, 0), this.NIVEIS_FONTE.length - 1);
    this.definirFonte(this.NIVEIS_FONTE[novo]);
    return this.NIVEIS_FONTE[novo];
  },

  obterContraste: () => localStorage.getItem('sea_contraste') || 'normal',
  definirContraste(contraste) {
    localStorage.setItem('sea_contraste', contraste);
    document.documentElement.dataset.contraste = contraste;
  },

  obterReduzirMovimento: () => localStorage.getItem('sea_reduzir_movimento') === 'true',
  definirReduzirMovimento(ativo) {
    localStorage.setItem('sea_reduzir_movimento', String(ativo));
    document.documentElement.dataset.reduzirMovimento = String(ativo);
  },

  // Padrão: notificações ativadas (só desativa se o operador desligar).
  obterNotificacoesAtivas: () => localStorage.getItem('sea_notificacoes_ativas') !== 'false',
  definirNotificacoesAtivas(ativo) {
    localStorage.setItem('sea_notificacoes_ativas', String(ativo));
  },

  obterIdioma: () => (typeof I18n !== 'undefined' ? I18n.obterIdioma() : localStorage.getItem('sea_idioma') || 'pt-BR'),
  definirIdioma(idioma) {
    // Quem guarda e aplica é o i18n.js; aqui fica só o atalho usado
    // pela tela de Configurações.
    if (typeof I18n !== 'undefined') I18n.definirIdioma(idioma);
    else localStorage.setItem('sea_idioma', idioma);
  },
};

// Versão exibida em Configurações > Sobre. Mantida em sincronia com a
// versão do pacote entregue.
const VERSAO_APP = '2.1.4';
