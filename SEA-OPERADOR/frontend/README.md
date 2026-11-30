# SEA Operador — painel web

## Idioma (português / inglês)

O painel tem tradução para inglês em `js/i18n.js`, escolhida em
**Perfil > Configurações > Idioma** e guardada no navegador
(`localStorage`), valendo em todas as telas.

**Como funciona:** o português continua escrito direto no HTML e no JS —
ele é o idioma de origem. Ao escolher English, o `i18n.js` percorre o
DOM e troca os textos pelo equivalente do dicionário, guardando o
original para conseguir voltar. Um `MutationObserver` cuida do que
aparece depois (listas carregadas da API, modais).

Optei por isso em vez de chaves (`data-i18n`) espalhadas porque o painel
tem mais de 300 textos, boa parte gerada por JavaScript: com chaves,
seria preciso reescrever todos esses pontos. Assim as telas continuam
legíveis em português e, se um texto novo ainda não estiver traduzido,
ele simplesmente aparece em português — nada quebra.

**Para traduzir um texto novo:** adicione o par em `TRADUCOES`, no
`js/i18n.js`, usando o texto em português exatamente como ele aparece
na tela.

**Limites conhecidos:**
- Textos montados com interpolação (`${nome} assumiu o atendimento`) não
  têm como casar com o dicionário e continuam em português.
- Datas, horas e números seguem o formato pt-BR.
- Conteúdo vindo do backend (descrições, mensagens do chat, nomes de
  setor gravados nas ocorrências) não é traduzido — é dado, não
  interface.
- Espanhol aparece no seletor como "em breve": não há dicionário, e
  aceitar deixaria o painel em português dizendo estar em espanhol.
