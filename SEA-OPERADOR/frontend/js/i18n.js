/* =========================================================
   i18n.js
   Tradução do painel para inglês.

   Como funciona: o português continua escrito direto no HTML e no JS —
   ele é o idioma de origem. Quando o operador escolhe English, este
   arquivo percorre o DOM e troca os textos pelo equivalente do
   dicionário abaixo, guardando o original para conseguir voltar.

   Por que assim, e não com chaves (data-i18n) espalhadas: o painel tem
   mais de 300 textos, boa parte gerada por JavaScript (tabelas, modais,
   avisos). Chaves exigiriam reescrever todos esses pontos; deste jeito
   as telas continuam legíveis em português e nada quebra se um texto
   novo ainda não estiver traduzido — ele simplesmente aparece em
   português.

   Um MutationObserver cuida do conteúdo que aparece depois (listas
   carregadas da API, modais abertos na hora).

   LIMITE CONHECIDO: textos montados com interpolação
   (`${nome} assumiu o atendimento`) não têm como ser casados no
   dicionário e continuam em português. Datas e horas seguem o formato
   pt-BR. Os dados vindos do backend (nomes de setor em ocorrências,
   mensagens do chat, descrições) também não são traduzidos — são
   conteúdo, não interface.
   ========================================================= */

const I18n = (function () {
  const CHAVE = 'sea_idioma';
  const IDIOMAS = ['pt-BR', 'en-US'];

  // Dicionário português -> inglês.
  const TRADUCOES = {
  "+ Adicionar operador": "+ Add operator",
  "A ocorrência sai do seu setor, fica sem operador e volta para \"Aguardando\" no setor escolhido — não é preciso indicar um operador específico.": "The incident leaves your sector, becomes unassigned and returns to \"Waiting\" in the chosen sector — no specific operator is needed.",
  "A pessoa não conseguirá abrir chamados pelo app até a suspensão ser liberada.": "The person will not be able to open incidents in the app until the suspension is lifted.",
  "A pessoa volta a abrir chamados pelo app. O motivo fica registrado nos logs": "The person can open incidents in the app again. The reason is recorded in the logs",
  "A+": "A+",
  "Abre um e-mail pronto para a equipe do SEA, com os dados da sua conta preenchidos.": "Opens a prefilled email to the SEA team with your account details.",
  "Abrir menu": "Open menu",
  "Acessibilidade": "Accessibility",
  "Acesso restrito a operadores autorizados da central de atendimento.": "Restricted to authorized dispatch center operators.",
  "Aguardando": "Waiting",
  "Aguardando atendimento": "Waiting to be handled",
  "Aguardando um operador deste setor": "Waiting for an operator from this sector",
  "Ainda não há ocorrências suficientes para gerar os relatórios.": "There aren't enough incidents yet to build the reports.",
  "Ajuda e feedback": "Help and feedback",
  "Alergia a medicamentos": "Drug allergies",
  "Alergias": "Allergies",
  "Alertas e avisos": "Alerts and warnings",
  "Alta": "High",
  "Alterar senha": "Change password",
  "Alto contraste": "High contrast",
  "Anexar imagem": "Attach image",
  "Anual (últimos 5 anos)": "Yearly (last 5 years)",
  "Aparência": "Appearance",
  "Após finalizada, o chat ficará disponível apenas para consulta.": "Once closed, the chat becomes read-only.",
  "Arquivos enviados": "Uploaded files",
  "Assumir ocorrência": "Take incident",
  "Assumiu": "Took",
  "Assumiu (setor)": "Took (sector)",
  "Atendidas x canceladas": "Handled vs cancelled",
  "Atendido por": "Handled by",
  "Atendimento": "In progress",
  "Atendimentos que ele(a) tiver em andamento voltam para a fila do setor, e ele(a) sai da sua equipe.": "Any incidents they are handling return to the sector queue, and they leave your team.",
  "Atenção: seu setor não tem coordenador cadastrado para revisar esta suspensão.": "Warning: your sector has no coordinator registered to review this suspension.",
  "Ativa ou desativa os toasts e o alerta de ocorrência crítica. O sino de notificações continua funcionando normalmente.": "Turns the toasts and the critical incident alert on or off. The notification bell keeps working normally.",
  "Atualizar": "Refresh",
  "Aumenta o contraste dos textos para facilitar a leitura.": "Increases text contrast to make reading easier.",
  "Aumenta ou diminui o texto em todo o painel.": "Increases or decreases text across the whole panel.",
  "Aumentar fonte": "Increase font",
  "Aumentar tamanho da fonte": "Increase font size",
  "Ação": "Action",
  "Ação: todas": "Action: all",
  "Ações registradas no painel": "Actions recorded in the panel",
  "A−": "A−",
  "Baixa": "Low",
  "Bombeiros": "Fire Department",
  "CPF": "Taxpayer ID",
  "Cancelada": "Cancelled",
  "Cancelar": "Cancel",
  "Cancelar ocorrência": "Cancel incident",
  "Cancelou": "Cancelled",
  "Cancelou (setor)": "Cancelled (sector)",
  "Cargo": "Job title",
  "Carregando ocorrência...": "Loading incident...",
  "Carregando...": "Loading...",
  "Central de Atendimento": "Dispatch Center",
  "Central de Atendimento SEA": "SEA Dispatch Center",
  "Chamar outro setor": "Call another sector",
  "Chamar setor": "Call sector",
  "Chamou setor": "Called sector",
  "Cidadão": "Citizen",
  "Claro": "Light",
  "Clique para abrir a ocorrência": "Click to open the incident",
  "Configurações": "Settings",
  "Confirmar": "Confirm",
  "Conta removida": "Account removed",
  "Contas de usuários do SEA App": "SEA App user accounts",
  "Coordenador de Setor": "Sector Coordinator",
  "Coordenador de setor": "Sector coordinator",
  "Coordenador também gerencia a equipe do setor e as contas de usuários do app.": "A coordinator also manages the sector team and app user accounts.",
  "Coordenação": "Coordination",
  "Coordenação de setor": "Sector coordination",
  "Criar conta": "Create account",
  "Criou operador": "Created operator",
  "Crítica": "Critical",
  "Dashboard": "Dashboard",
  "Data e hora": "Date and time",
  "Data/hora": "Date/time",
  "Delegacia da Mulher": "Women's Police Station",
  "Desativa animações e transições da interface.": "Turns off interface animations and transitions.",
  "Descreva antes de confirmar.": "Describe it before confirming.",
  "Descreva o motivo do cancelamento": "Describe the reason for cancelling",
  "Descreva o motivo do cancelamento.": "Describe the reason for cancelling.",
  "Descreva o motivo — a coordenação vai analisar esta decisão.": "Describe the reason — coordination will review this decision.",
  "Descreva o que foi resolvido": "Describe what was resolved",
  "Descreva o que foi resolvido.": "Describe what was resolved.",
  "Descrição": "Description",
  "Descrição da resolução": "Resolution description",
  "Digite sua mensagem": "Type your message",
  "Digite sua mensagem...": "Type your message...",
  "Diminuir fonte": "Decrease font",
  "Diminuir tamanho da fonte": "Decrease font size",
  "Disque-Denúncia": "Anonymous Tip Line",
  "Diário (últimos 14 dias)": "Daily (last 14 days)",
  "Doenças / condições": "Illnesses / conditions",
  "E-mail": "Email",
  "E-mail ou matrícula": "Email or staff ID",
  "E-mail/matrícula ou senha inválidos.": "Invalid email/staff ID or password.",
  "Editar perfil": "Edit profile",
  "Ela será movida para o histórico e não poderá mais ser atendida.": "It will move to the history and can no longer be handled.",
  "Ela verá o motivo e os telefones de emergência (190, 192, 193).": "They will see the reason and the emergency numbers (190, 192, 193).",
  "Em atendimento": "In progress",
  "Emoji": "Emoji",
  "Encerrar atendimento do setor": "Close this sector's handling",
  "Encerrar sessão": "End session",
  "Encontrou um problema ou tem uma sugestão?": "Found a problem or have a suggestion?",
  "Endereço": "Address",
  "English": "English",
  "Entrar": "Sign in",
  "Entrar no painel": "Sign in to the panel",
  "Enviar": "Send",
  "Enviar feedback": "Send feedback",
  "Enviar imagem": "Send image",
  "Equipe de": "Team of",
  "Escolha entre o tema claro ou escuro para o painel.": "Choose between the light or dark theme for the panel.",
  "Escuro": "Dark",
  "Español (em breve)": "Español (em breve)",
  "Esqueci minha senha": "Forgot my password",
  "Essas informações são as que o próprio cidadão cadastrou e podem estar incompletas.": "This information was entered by the citizen and may be incomplete.",
  "Esta área é exclusiva de coordenadores de setor.": "This area is for sector coordinators only.",
  "Ex.: Trote, endereço não localizado, ocorrência duplicada...": "E.g.: Prank call, address not found, duplicate incident...",
  "Ex.: Vítima atendida e encaminhada ao hospital X...": "E.g.: Victim treated and taken to hospital X...",
  "Ex.: apurado com o operador; chamado era legítimo": "E.g.: checked with the operator; the call was legitimate",
  "Ex.: chamado falso; ao ser questionado, confirmou que era brincadeira": "E.g.: false call; when questioned, admitted it was a joke",
  "Ex.: trotes repetidos nas ocorrências OC-0012 e OC-0015": "E.g.: repeated prank calls on incidents OC-0012 and OC-0015",
  "Fechar": "Close",
  "Filtrar por ação": "Filter by action",
  "Filtrar por operador": "Filter by operator",
  "Filtrar por prioridade": "Filter by priority",
  "Filtrar por status": "Filter by status",
  "Filtrar por tipo": "Filter by type",
  "Filtrar usuários": "Filter users",
  "Finalizada": "Closed",
  "Finalizada em": "Closed on",
  "Finalizadas hoje": "Closed today",
  "Finalizar": "Close",
  "Finalizar ocorrência": "Close incident",
  "Finalizou": "Closed",
  "Finalizou (setor)": "Closed (sector)",
  "Função": "Role",
  "Grande": "Large",
  "Granularidade do gráfico de atendidas x canceladas": "Granularity of the handled vs cancelled chart",
  "Histórico": "History",
  "Histórico de ocorrências": "Incident history",
  "Idioma": "Language",
  "Idioma do aplicativo": "App language",
  "Imagem enviada": "Image sent",
  "Imagem enviada pelo cidadão": "Image sent by the citizen",
  "Informações da ocorrência": "Incident details",
  "Informações médicas —": "Medical information —",
  "Inserir emoji": "Insert emoji",
  "Latitude": "Latitude",
  "Lembrar-me": "Remember me",
  "Liberar acesso ao app": "Restore app access",
  "Liberou usuário": "Unsuspended user",
  "Lista de ocorrências ativas": "Active incident list",
  "Localização": "Location",
  "Localização da ocorrência": "Incident location",
  "Localização enviada": "Location sent",
  "Login": "Login",
  "Logs": "Logs",
  "Logs de atividade": "Activity logs",
  "Longitude": "Longitude",
  "Marcar todas as notificações como lidas": "Mark all notifications as read",
  "Matrícula": "Staff ID",
  "Mensal (últimos 12 meses)": "Monthly (last 12 months)",
  "Meu perfil": "My profile",
  "Motivo (obrigatório)": "Reason (required)",
  "Motivo não registrado.": "No reason recorded.",
  "Mudar de setor": "Change sector",
  "Mudou setor": "Changed sector",
  "Mudou setor de operador": "Changed operator's sector",
  "Muito grande": "Very large",
  "Média": "Medium",
  "Mínimo de 6 caracteres. Repasse ao operador para o primeiro acesso.": "At least 6 characters. Give it to the operator for their first sign-in.",
  "Nenhum usuário encontrado.": "No users found.",
  "Nenhuma atividade registrada com os filtros selecionados.": "No activity recorded for the selected filters.",
  "Nenhuma mensagem ainda —": "No messages yet —",
  "Nenhuma ocorrência encontrada com os filtros selecionados.": "No incidents match the selected filters.",
  "Nenhuma ocorrência encontrada no histórico com os filtros selecionados.": "No incidents in the history match the selected filters.",
  "Nome": "Name",
  "Nome completo": "Full name",
  "Normal": "Normal",
  "Notificações": "Notifications",
  "Nova ocorrência": "New incident",
  "Novas mensagens": "New messages",
  "Novas ocorrências": "New incidents",
  "Nº": "No.",
  "Não definido": "Not set",
  "Não foi possível assumir esta ocorrência.": "Could not take this incident.",
  "Não foi possível assumir este setor.": "Could not take this sector.",
  "Não foi possível cancelar a ocorrência.": "Could not cancel the incident.",
  "Não foi possível chamar esse setor.": "Could not call that sector.",
  "Não foi possível concluir.": "Could not complete the action.",
  "Não foi possível entrar. Tente novamente.": "Could not sign in. Please try again.",
  "Não foi possível enviar a imagem.": "Could not send the image.",
  "Não foi possível finalizar a ocorrência.": "Could not close the incident.",
  "Não foi possível liberar": "Could not lift the suspension",
  "Não foi possível mudar o setor": "Could not change the sector",
  "Não foi possível remover": "Could not remove",
  "Não foi possível suspender": "Could not suspend",
  "Não foi possível suspender o usuário.": "Could not suspend the user.",
  "Não foi possível transferir a ocorrência.": "Could not transfer the incident.",
  "Não foi possível transferir para o outro setor.": "Could not transfer to the other sector.",
  "Não foi possível. Tentar de novo": "Failed. Try again",
  "Não informado": "Not provided",
  "O histórico de atendimentos é mantido.": "The handling history is kept.",
  "O setor escolhido passa a atender esta mesma ocorrência em paralelo, com seu próprio operador — sem tirar o seu setor de cena.": "The chosen sector handles this same incident in parallel, with its own operator — your sector stays on it.",
  "O usuário deixa de abrir chamados pelo app até a": "The user cannot open incidents in the app until the",
  "Ocorrência": "Incident",
  "Ocorrência cancelada — somente consulta": "Incident cancelled — read-only",
  "Ocorrência finalizada — somente consulta": "Incident closed — read-only",
  "Ocorrências": "Incidents",
  "Ocorrências ativas": "Active incidents",
  "Ocorrências finalizadas e canceladas": "Closed and cancelled incidents",
  "Online": "Online",
  "Operador": "Operator",
  "Operador criado": "Operator created",
  "Operador de Central": "Dispatch Operator",
  "Operador de destino": "Target operator",
  "Operador removido": "Operator removed",
  "Operador: todos": "Operator: all",
  "Operadores do setor": "Sector operators",
  "Ordem de chamado (mais antiga primeiro)": "Call order (oldest first)",
  "Ordem de chamado (mais recente primeiro)": "Call order (newest first)",
  "Ordenar ocorrências": "Sort incidents",
  "Painel do operador para receber, acompanhar e responder às ocorrências de emergência registradas pelos cidadãos em tempo real.": "Operator panel to receive, track and respond to emergency incidents reported by citizens in real time.",
  "Para alterar sua senha, entre em contato com o administrador da central SEA.": "To change your password, contact the SEA center administrator.",
  "Para redefinir sua senha, entre em contato com o administrador da central SEA.": "To reset your password, contact the SEA center administrator.",
  "Pequena": "Small",
  "Perfil": "Profile",
  "Perfil atualizado": "Profile updated",
  "Pesquisar ocorrência...": "Search incidents...",
  "Pesquisar por nome, e-mail, CPF ou telefone...": "Search by name, email, taxpayer ID or phone...",
  "Pesquisar por nº, cidadão, operador ou descrição...": "Search by no., citizen, operator or description...",
  "Pesquisar por operador, ocorrência ou descrição...": "Search by operator, incident or description...",
  "Polícia": "Police",
  "Polícia Civil": "Civil Police",
  "Polícia Federal": "Federal Police",
  "Polícia Rodoviária Estadual": "State Highway Police",
  "Polícia Rodoviária Federal": "Federal Highway Police",
  "Por operador": "By operator",
  "Por tipo de emergência": "By emergency type",
  "Por área de atendimento": "By service area",
  "Português (Brasil)": "Português (Brasil)",
  "Prioridade": "Priority",
  "Prioridade: todas": "Priority: all",
  "Quando": "When",
  "RA": "Region",
  "Reduzir movimento": "Reduce motion",
  "Relatórios": "Reports",
  "Remover conta do usuário": "Remove user account",
  "Remover operador": "Remove operator",
  "Removeu operador": "Removed operator",
  "Removeu usuário": "Removed user",
  "Resumo de ocorrências": "Incident summary",
  "SAMU": "Ambulance (SAMU)",
  "SEA": "SEA",
  "SEA — Atendimento da Ocorrência": "SEA — Incident Handling",
  "SEA — Coordenação de Setor": "SEA — Sector Coordination",
  "SEA — Dashboard": "SEA — Dashboard",
  "SEA — Em atendimento": "SEA — In Progress",
  "SEA — Histórico de Ocorrências": "SEA — Incident History",
  "SEA — Login do Operador": "SEA — Operator Login",
  "SEA — Logs de Atividade": "SEA — Activity Logs",
  "SEA — Meu Perfil": "SEA — My Profile",
  "SEA — Ocorrências": "SEA — Incidents",
  "SEA — Sistema de Emergência Acessível": "SEA — Accessible Emergency System",
  "Sair": "Sign out",
  "Secretaria dos Direitos Humanos": "Human Rights Department",
  "Selecione o operador do seu setor que vai continuar este atendimento.": "Choose the operator from your sector who will continue handling this incident.",
  "Selecione o setor a chamar.": "Choose the sector to call.",
  "Selecione o setor de destino.": "Choose the target sector.",
  "Selecione um arquivo de imagem.": "Choose an image file.",
  "Selecione um operador de destino.": "Choose a target operator.",
  "Sem operador": "Unassigned",
  "Semanal (últimas 8 semanas)": "Weekly (last 8 weeks)",
  "Senha": "Password",
  "Senha provisória": "Temporary password",
  "Setor": "Sector",
  "Setor a chamar": "Sector to call",
  "Setor alterado": "Sector changed",
  "Setor de destino": "Target sector",
  "Setores envolvidos": "Sectors involved",
  "Seus atendimentos em andamento": "Your ongoing incidents",
  "Sistema de Emergência Acessível": "Accessible Emergency System",
  "Situação": "Status",
  "Sobre": "About",
  "Altera o idioma de todo o painel.": "Changes the language of the whole panel.",
  "Idioma das mensagens": "Message language",
  "Idioma em que você conversa no chat. As mensagens de quem usa outro idioma chegam traduzidas automaticamente, com o texto original disponível.": "The language you chat in. Messages from people using another language arrive translated automatically, with the original text available.",
  "🌐 Traduzido — ver original": "🌐 Translated — show original",
  "🌐 Traduzido — ocultar original": "🌐 Translated — hide original",
  "Não foi possível salvar o idioma das mensagens.": "Could not save the message language.",
  "Somente suspensos": "Suspended only",
  "Status": "Status",
  "Status: todos": "Status: all",
  "Sua sessão foi encerrada por inatividade. Entre novamente para continuar.": "Your session ended due to inactivity. Sign in again to continue.",
  "Suas informações foram salvas com sucesso.": "Your details were saved successfully.",
  "Suspender usuário": "Suspend user",
  "Suspender usuário (trote)": "Suspend user (prank call)",
  "Suspender usuário por trote": "Suspend user for prank calling",
  "Suspendeu usuário": "Suspended user",
  "Suspensão liberada": "Suspension lifted",
  "Tamanho da fonte": "Font size",
  "Telefone": "Phone",
  "Tem certeza que deseja encerrar sua sessão?": "Are you sure you want to end your session?",
  "Tem certeza que deseja sair do painel SEA?": "Are you sure you want to sign out of the SEA panel?",
  "Tema": "Theme",
  "Texto livre, exibido no perfil (ex.: \"Operador de Central\").": "Free text, shown on the profile (e.g.: \"Dispatch Operator\").",
  "Tipo": "Type",
  "Tipo sanguíneo": "Blood type",
  "Tipo: todos": "Type: all",
  "Todos": "All",
  "Total de ocorrências": "Total incidents",
  "Transferir": "Transfer",
  "Transferir p/ operador": "Transfer to operator",
  "Transferir p/ setor": "Transfer to sector",
  "Transferir para operador": "Transfer to operator",
  "Transferir para outro setor": "Transfer to another sector",
  "Transferir setor": "Transfer sector",
  "Transferiu (operador)": "Transferred (operator)",
  "Transferiu (setor)": "Transferred (sector)",
  "Use sua matrícula ou e-mail institucional para acessar.": "Use your staff ID or work email to sign in.",
  "Usuário suspenso": "User suspended",
  "Usuários do app": "App users",
  "Veja a lista completa em": "See the full list in",
  "Versão do aplicativo": "App version",
  "Voltar": "Back",
  "coordenação do seu setor": "coordination of your sector",
  "e é enviado ao operador que aplicou a suspensão.": "and sent to the operator who applied the suspension.",
  "liberar — você não poderá reverter sozinho. Ele verá o motivo e os telefones 190, 192 e 193.": "lifts it — you cannot undo this yourself. They will see the reason and the emergency numbers 190, 192 and 193.",
  "operador@sea.gov.br ou matrícula": "operator@sea.gov.br or staff ID",
  "para um novo cadastro. As ocorrências já registradas continuam no histórico. Esta ação não pode ser desfeita.": "for a new sign-up. Incidents already recorded stay in the history. This action cannot be undone.",
  "🛈 Ambiente de demonstração — use qualquer e-mail e senha com 4+ caracteres para simular o login.": "🛈 Demo environment — use any email and a password with 4+ characters to simulate the login.",
  };

  // Atributos cujo valor é texto visível ao usuário.
  const ATRIBUTOS = ['placeholder', 'title', 'aria-label', 'alt'];

  // Onde não faz sentido traduzir: código, conteúdo do usuário e campos
  // de digitação (trocar o que a pessoa escreveu seria perder o texto).
  const TAGS_IGNORADAS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA']);

  let idiomaAtual = localStorage.getItem(CHAVE) || 'pt-BR';
  if (!IDIOMAS.includes(idiomaAtual)) idiomaAtual = 'pt-BR';

  let observador = null;

  // Mesma tabela com os espaços internos normalizados: no HTML um texto
  // pode estar quebrado em várias linhas e indentado, e sem isso ele
  // nunca casaria com a chave do dicionário.
  const TRADUCOES_NORMALIZADAS = {};
  Object.keys(TRADUCOES).forEach((chave) => {
    TRADUCOES_NORMALIZADAS[chave.replace(/\s+/g, ' ').trim()] = TRADUCOES[chave];
  });

  function traduzir(texto) {
    const limpo = texto.trim();
    if (!limpo) return null;
    const traducao = TRADUCOES[limpo] || TRADUCOES_NORMALIZADAS[limpo.replace(/\s+/g, ' ')];
    if (!traducao) return null;
    // Preserva os espaços/quebras ao redor, senão o espaçamento do HTML muda.
    return texto.replace(limpo, traducao);
  }

  function aplicarEmNo(no) {
    if (no.nodeType === Node.TEXT_NODE) {
      const pai = no.parentElement;
      if (!pai || TAGS_IGNORADAS.has(pai.tagName)) return;

      if (idiomaAtual === 'pt-BR') {
        // Volta ao original guardado na primeira tradução.
        if (no.__textoPt !== undefined) {
          no.nodeValue = no.__textoPt;
          delete no.__textoPt;
        }
        return;
      }

      const origem = no.__textoPt !== undefined ? no.__textoPt : no.nodeValue;
      const traduzido = traduzir(origem);
      if (traduzido && traduzido !== no.nodeValue) {
        if (no.__textoPt === undefined) no.__textoPt = origem;
        no.nodeValue = traduzido;
      }
      return;
    }

    if (no.nodeType !== Node.ELEMENT_NODE) return;

    ATRIBUTOS.forEach((attr) => {
      if (!no.hasAttribute(attr)) return;
      const guardado = `__pt_${attr}`;

      if (idiomaAtual === 'pt-BR') {
        if (no.dataset[guardado] !== undefined) {
          no.setAttribute(attr, no.dataset[guardado]);
          delete no.dataset[guardado];
        }
        return;
      }

      const origem = no.dataset[guardado] !== undefined ? no.dataset[guardado] : no.getAttribute(attr);
      const traduzido = traduzir(origem);
      if (traduzido && traduzido !== no.getAttribute(attr)) {
        if (no.dataset[guardado] === undefined) no.dataset[guardado] = origem;
        no.setAttribute(attr, traduzido);
      }
    });
  }

  /** Traduz (ou restaura) tudo dentro de um elemento. */
  function aplicar(raiz) {
    const alvo = raiz || document.body;
    if (!alvo) return;

    aplicarEmNo(alvo);
    const caminhador = document.createTreeWalker(alvo, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let no = caminhador.nextNode();
    while (no) {
      aplicarEmNo(no);
      no = caminhador.nextNode();
    }

    document.documentElement.lang = idiomaAtual === 'en-US' ? 'en' : 'pt-BR';
  }

  /** Observa o que for inserido depois (listas da API, modais). */
  function observar() {
    if (observador || !document.body) return;
    observador = new MutationObserver((mutacoes) => {
      if (idiomaAtual === 'pt-BR') return;
      for (const m of mutacoes) {
        // Texto alterado no lugar (ex.: contador que muda de valor).
        // Não há risco de laço: só reescrevemos quando a tradução é
        // diferente do que já está lá.
        if (m.type === 'characterData') {
          aplicarEmNo(m.target);
          continue;
        }
        if (m.type === 'attributes') {
          aplicarEmNo(m.target);
          continue;
        }
        m.addedNodes.forEach((no) => {
          if (no.nodeType === Node.TEXT_NODE) aplicarEmNo(no);
          else if (no.nodeType === Node.ELEMENT_NODE) aplicar(no);
        });
      }
    });
    observador.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATRIBUTOS,
    });
  }

  function definirIdioma(idioma) {
    if (!IDIOMAS.includes(idioma)) idioma = 'pt-BR';
    idiomaAtual = idioma;
    localStorage.setItem(CHAVE, idioma);
    aplicar(document.body);
  }

  function obterIdioma() {
    return idiomaAtual;
  }

  /** Traduz um texto solto (para strings montadas em JavaScript). */
  function t(texto) {
    if (idiomaAtual === 'pt-BR') return texto;
    return TRADUCOES[String(texto).trim()] || texto;
  }

  document.addEventListener('DOMContentLoaded', () => {
    aplicar(document.body);
    observar();
  });

  return { definirIdioma, obterIdioma, aplicar, t, IDIOMAS };
})();
