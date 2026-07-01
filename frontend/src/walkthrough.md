# Walkthrough: Sistema de Visibilidade de Agendamentos e Agenda de Revisão Espaçada

Implementação de um sistema visual completo para exibir quando cada flashcard voltará a aparecer, incluindo rastreamento do fuso horário local e persistência em todas as telas (sessão de estudos, gerenciamento de cartões, listagem de baralhos e painel geral).

## 🛠️ Mudanças Realizadas

### 1. Formatador de Datas e Status do Agendamento
Criado o arquivo utilitário [dateFormatter.ts](file:///c:/Users/iaraf/OneDrive/Desktop/SynkaApp/frontend/src/utils/dateFormatter.ts):
* **`formatNextReview`:** Formata de modo amigável e relativo o tempo restante até a próxima data de revisão. Exibe:
  * *"Hoje às 18:30"* ou *"Amanhã às 09:00"*.
  * *"Em 3 dias"*, *"Em 2 semanas"*, ou *"Em 1 mês"* para previsões mais longas.
  * Data completa e hora (*"dd/MM/yyyy às HH:mm"*) para datas passadas/atrasadas.
* **`getCardDueStatus`:** Classifica o estado de agendamento em uma de 4 categorias:
  * **Novo:** Nunca revisado.
  * **Disponível:** Agendado para hoje.
  * **Agendado:** Agendado para dias futuros.
  * **Atrasado:** Data de vencimento menor que a data atual (do dia anterior ou antes).
* **Colorizações Temáticas:** Funções utilitárias de estilo para fornecer cores consistentes aos badges de status de repetição e de agendamento (Novo, Aprendendo, Em revisão, Difícil, Dominado, Disponível, Atrasado, Agendado).

### 2. Confirmação Imediata após Responder
No arquivo [StudySession.tsx](file:///c:/Users/iaraf/OneDrive/Desktop/SynkaApp/frontend/src/pages/StudySession.tsx):
* Ao avaliar o cartão (clicar em Errei, Difícil, Bom ou Fácil), o sistema executa o algoritmo SM-2 e, antes de avançar, exibe um **Toast Visual Flutuante** no canto inferior direito:
  * *"Próxima revisão: Em 3 dias"* ou *"Próxima revisão: Amanhã às 09:00"*.
* Esse toast é atualizado reativamente e some de forma suave após 2.2 segundos sem atrapalhar a digitação e cliques rápidos do usuário.

### 3. Painel de Repetição Espaçada na Edição de Cartões
No arquivo [CardManager.tsx](file:///c:/Users/iaraf/OneDrive/Desktop/SynkaApp/frontend/src/pages/CardManager.tsx):
* Quando o usuário edita um cartão existente, um painel informativo de leitura em destaque exibe:
  * **Última Revisão:** Data e hora completas.
  * **Próxima Revisão:** Expressão amigável da próxima revisão calculada.
  * **Intervalo Atual:** Em dias.
  * **Fator de Facilidade:** Em multiplicadores (ex: `2.6x`).
  * **Contadores de Uso:** Total de revisões concluídas e total de erros acumulados.
  * **Histórico Recente:** Uma pequena tabela rolável listando as últimas 4 revisões com horário, avaliação do usuário (Errei/Bom/etc), transição do intervalo (ex: `1d ➔ 6d`) e tempo gasto na resposta.

### 4. Indicadores Visuais na Listagem
No arquivo [CardManager.tsx](file:///c:/Users/iaraf/OneDrive/Desktop/SynkaApp/frontend/src/pages/CardManager.tsx):
* Cada item da listagem de flashcards ganhou uma coluna exclusiva de metadados:
  * Dois badges coloridos: um com o **Status** do cartão (Novo, Aprendendo, Em Revisão, Difícil ou Dominado) e outro com a **Situação de Agendamento** (Disponível, Agendado, Atrasado, Novo).
  * Data amigável da próxima revisão.
  * Intervalo ativo no momento.

### 5. Widgets de Agenda no Dashboard
No arquivo [Dashboard.tsx](file:///c:/Users/iaraf/OneDrive/Desktop/SynkaApp/frontend/src/pages/Dashboard.tsx):
* Adicionada a seção **Repetição Espaçada e Agenda** no fim da página:
  * **Previsão de Revisões:** Três caixas de KPI mostrando a quantidade exata de cartões para revisar **Hoje**, **Amanhã** e cartões **Atrasados**, além do detalhamento de novos disponíveis e cartões em aprendizado rápido.
  * **Gráfico de Agenda de Revisões (Próximos 7 Dias):** Gráfico de barras interativo exibindo a carga de trabalho futura planejada da semana com tooltips detalhados por data.

---

## 🧪 Testes e Validação
* Compilação do Vite concluída sem erros ou avisos de importação.
* Ações de resposta atualizam o feedback na hora no navegador, e a listagem de cartões exibe os badges de agendamento coloridos corretamente.
