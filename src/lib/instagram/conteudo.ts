/**
 * Calendário de conteúdo do Instagram: um carrossel e um story por dia.
 * Cada dia tem um tema de carrossel e um tema de story diferentes.
 * Ao chegar ao fim da lista, o ciclo recomeça do primeiro dia.
 * Para acrescentar dias, basta colocar novos itens no fim de `DIAS`.
 */

export const PALAVRA_CHAVE = "ORGANIZA";

export type Dica = { titulo: string; texto: string };

export type DiaDeConteudo = {
  tema: string;
  capa: { chamada: string; titulo: string; subtitulo: string };
  dicas: [Dica, Dica, Dica];
  /** Última tela: como o OrganizeFácil ajuda nesse tema. */
  fechamento: { titulo: string; texto: string };
  /** Primeira linha da legenda, em forma de pergunta. */
  gancho: string;
  /** Parágrafo da legenda com os benefícios. */
  paragrafo: string;
  /** Comentário publicado logo depois do post (para fixar no app). */
  comentario: string;
  story: { chamada: string; titulo: string; texto: string };
};

const HASHTAGS = "#financaspessoais #organizacaofinanceira #educacaofinanceira #controlefinanceiro";

export const DIAS: DiaDeConteudo[] = [
  {
    tema: "Gastos invisíveis",
    capa: {
      chamada: "Finanças pessoais",
      titulo: "Para onde vai o seu dinheiro?",
      subtitulo: "Os gastos que ninguém vê são os que mais pesam no fim do mês. Arraste e descubra.",
    },
    dicas: [
      { titulo: "Os pequenos somam", texto: "Cafezinho, taxa de entrega e lanche parecem nada no dia, mas viram centenas de reais no mês." },
      { titulo: "Anote tudo por 30 dias", texto: "Só registrar cada gasto por um mês já mostra onde o dinheiro escapa." },
      { titulo: "Separe por categoria", texto: "Mercado, transporte, lazer: ver os números lado a lado deixa claro onde cortar." },
    ],
    fechamento: { titulo: "Veja tudo num lugar só", texto: "No OrganizeFácil cada gasto cai na sua categoria e você vê o mês inteiro num painel." },
    gancho: "Você sabe exatamente para onde foi o seu salário do mês passado?",
    paragrafo: "A maioria das pessoas não sabe, e não é falta de esforço: são os gastos pequenos e invisíveis. Com o OrganizeFácil você registra em segundos e enxerga o mês inteiro por categoria.",
    comentario: "Qual gasto pequeno mais pesa no seu mês? Conta aqui 👇 E comenta ORGANIZA que eu te mando o link do app.",
    story: { chamada: "Pergunta do dia", titulo: "Quanto você gastou com delivery este mês?", texto: "Se a resposta foi \"não sei\", está na hora de organizar." },
  },
  {
    tema: "Regra 50-30-20",
    capa: {
      chamada: "Método simples",
      titulo: "A regra 50-30-20 para o seu salário",
      subtitulo: "Um jeito fácil de dividir o dinheiro sem planilha complicada.",
    },
    dicas: [
      { titulo: "50% para o essencial", texto: "Aluguel, contas da casa, mercado e transporte: o que você precisa para viver." },
      { titulo: "30% para o que você gosta", texto: "Lazer, restaurantes, roupas e hobbies. Sem culpa, mas com limite." },
      { titulo: "20% para o futuro", texto: "Reserva de emergência, metas e quitar dívidas. Pague primeiro a você mesmo." },
    ],
    fechamento: { titulo: "Coloque a regra em prática", texto: "Defina um orçamento por categoria no OrganizeFácil e acompanhe o planejado contra o realizado." },
    gancho: "Já ouviu falar da regra 50-30-20?",
    paragrafo: "É uma das formas mais simples de dividir o salário: metade para o essencial, 30% para o que você gosta e 20% para o futuro. No OrganizeFácil você monta esse orçamento e vê se está dentro do limite.",
    comentario: "Seu salário hoje está mais perto de qual divisão? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Dica rápida", titulo: "Pague primeiro a você mesmo", texto: "Separe o dinheiro da meta assim que o salário cair, e não com o que sobrar." },
  },
  {
    tema: "Reserva de emergência",
    capa: {
      chamada: "Segurança",
      titulo: "Reserva de emergência: por onde começar",
      subtitulo: "O dinheiro que te protege quando o imprevisto aparece.",
    },
    dicas: [
      { titulo: "Calcule seu custo mensal", texto: "Some tudo o que você gasta por mês com o essencial. Esse é o ponto de partida." },
      { titulo: "Mire em 6 meses", texto: "O ideal é ter de 3 a 6 meses do custo mensal guardados. Comece com o primeiro." },
      { titulo: "Deixe fácil de sacar", texto: "A reserva precisa estar num lugar seguro e com resgate rápido, separada do dia a dia." },
    ],
    fechamento: { titulo: "Acompanhe quanto falta", texto: "Crie a meta da reserva no OrganizeFácil e veja o progresso a cada depósito." },
    gancho: "Se o seu salário parasse hoje, por quantos meses você se manteria?",
    paragrafo: "A reserva de emergência é o primeiro passo de qualquer organização financeira. No OrganizeFácil você cria a meta, registra cada depósito e vê exatamente quanto falta.",
    comentario: "Você já tem reserva de emergência? Responde com 👍 ou 👎. E comenta ORGANIZA para receber o link.",
    story: { chamada: "Você sabia?", titulo: "Reserva não é investimento para ficar rico", texto: "É o dinheiro que evita que um imprevisto vire dívida." },
  },
  {
    tema: "Fatura do cartão",
    capa: {
      chamada: "Cartão de crédito",
      titulo: "A fatura do cartão sempre te assusta?",
      subtitulo: "Três hábitos para nunca mais abrir a fatura com medo.",
    },
    dicas: [
      { titulo: "Registre na hora da compra", texto: "Anote cada compra no momento em que ela acontece, não quando a fatura chega." },
      { titulo: "Conheça o dia de fechamento", texto: "Compras feitas depois do fechamento caem na fatura seguinte. Use isso a seu favor." },
      { titulo: "Some as parcelas futuras", texto: "Cada parcelado compromete os próximos meses. Veja o total antes de parcelar de novo." },
    ],
    fechamento: { titulo: "A fatura certa, sem susto", texto: "No OrganizeFácil cada compra cai na fatura do mês certo, pelo fechamento e vencimento do seu cartão." },
    gancho: "Você já abriu a fatura do cartão e levou um susto?",
    paragrafo: "O problema quase nunca é uma compra grande, e sim a soma das pequenas e das parcelas. Com o OrganizeFácil você vê a fatura se formando ao longo do mês, sem surpresa no vencimento.",
    comentario: "Qual dessas dicas você vai começar a usar? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Dica rápida", titulo: "Antes de parcelar, olhe a fatura dos próximos meses", texto: "Parcela pequena hoje pode apertar o orçamento lá na frente." },
  },
  {
    tema: "Assinaturas esquecidas",
    capa: {
      chamada: "Gastos fixos",
      titulo: "Quanto você paga de assinaturas por ano?",
      subtitulo: "Streaming, apps e academia: o gasto que se repete sem você perceber.",
    },
    dicas: [
      { titulo: "Liste todas", texto: "Olhe a fatura dos últimos 3 meses e anote cada cobrança que se repete." },
      { titulo: "Multiplique por 12", texto: "R$ 40 por mês parece pouco. R$ 480 por ano já faz você pensar duas vezes." },
      { titulo: "Cancele o que não usa", texto: "Se você não usou no último mês, cancele. Dá para assinar de novo quando quiser." },
    ],
    fechamento: { titulo: "Todas num lugar só", texto: "O OrganizeFácil soma suas assinaturas por mês e por ano, para você decidir o que fica." },
    gancho: "Quantas assinaturas você paga hoje? Tem certeza?",
    paragrafo: "Assinaturas são o gasto mais fácil de esquecer, porque se repetem sozinhas. No OrganizeFácil você cadastra todas e vê quanto elas somam por mês e por ano.",
    comentario: "Conta aqui: quantas assinaturas você tem? 👇 E comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Desafio de hoje", titulo: "Abra sua fatura e conte as assinaturas", texto: "Cancele pelo menos uma que você não usou este mês." },
  },
  {
    tema: "Orçamento por categoria",
    capa: {
      chamada: "Planejamento",
      titulo: "Orçamento não é proibição",
      subtitulo: "É decidir antes para onde o seu dinheiro vai.",
    },
    dicas: [
      { titulo: "Comece pelo histórico", texto: "Veja quanto você gastou em cada categoria nos últimos meses antes de definir limites." },
      { titulo: "Defina limites realistas", texto: "Cortar tudo de uma vez não dura. Reduza um pouco por mês." },
      { titulo: "Revise toda semana", texto: "Uma olhada rápida no meio do mês evita estourar o limite no final." },
    ],
    fechamento: { titulo: "Planejado x realizado", texto: "No OrganizeFácil você define quanto quer gastar em cada categoria e acompanha em tempo real." },
    gancho: "Você faz orçamento ou só descobre o que gastou no fim do mês?",
    paragrafo: "Orçamento não é viver na restrição, é escolher antes. No OrganizeFácil você define limites por categoria, como mercado e lazer, e vê o planejado contra o realizado.",
    comentario: "Qual categoria mais estoura no seu orçamento? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Pergunta do dia", titulo: "Qual categoria mais estoura no seu mês?", texto: "Mercado, lazer ou delivery? Defina um limite para ela hoje." },
  },
  {
    tema: "Sair das dívidas",
    capa: {
      chamada: "Dívidas",
      titulo: "Como sair das dívidas passo a passo",
      subtitulo: "Um plano simples para recuperar o controle.",
    },
    dicas: [
      { titulo: "Liste todas as dívidas", texto: "Valor total, parcela e juros de cada uma. Encarar os números é o primeiro passo." },
      { titulo: "Ataque os maiores juros", texto: "Cartão rotativo e cheque especial costumam ter os juros mais altos. Comece por eles." },
      { titulo: "Negocie", texto: "Muitos credores oferecem desconto para quitar. Pergunte antes de aceitar a primeira proposta." },
    ],
    fechamento: { titulo: "Veja quanto falta para quitar", texto: "Cadastre suas dívidas no OrganizeFácil e acompanhe cada parcela até a última." },
    gancho: "Sente que as dívidas nunca diminuem?",
    paragrafo: "Sem um plano, a gente paga a parcela e a dívida continua lá. No OrganizeFácil você cadastra cada dívida, acompanha os pagamentos e vê o quanto falta para ficar livre.",
    comentario: "Você prefere quitar primeiro a menor ou a de maior juros? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Dica rápida", titulo: "Comece pela dívida com os maiores juros", texto: "Cada mês que ela fica aberta custa mais caro." },
  },
  {
    tema: "Metas que funcionam",
    capa: {
      chamada: "Metas",
      titulo: "Por que suas metas não saem do papel",
      subtitulo: "E como transformar sonho em plano.",
    },
    dicas: [
      { titulo: "Dê um valor e uma data", texto: "\"Viajar\" é um sonho. \"R$ 3.000 até julho\" é uma meta." },
      { titulo: "Divida por mês", texto: "Quanto você precisa guardar por mês para chegar lá? Esse é o seu compromisso." },
      { titulo: "Acompanhe o progresso", texto: "Ver a barra andando motiva a continuar, mesmo nos meses difíceis." },
    ],
    fechamento: { titulo: "Metas com quanto falta", texto: "No OrganizeFácil você cria metas, registra os depósitos e vê o progresso até o objetivo." },
    gancho: "Qual meta você prometeu para este ano e ainda não começou?",
    paragrafo: "Meta sem valor e sem data vira só vontade. No OrganizeFácil você define quanto e até quando, e acompanha cada passo até chegar lá.",
    comentario: "Qual é a sua próxima meta? Escreve aqui 👇 E comenta ORGANIZA para receber o link.",
    story: { chamada: "Exercício", titulo: "Escreva sua meta com valor e data", texto: "Exemplo: R$ 2.000 de reserva até março." },
  },
  {
    tema: "Compras parceladas",
    capa: {
      chamada: "Parcelamentos",
      titulo: "O perigo das parcelas pequenas",
      subtitulo: "Uma parcela não pesa. Dez parcelas juntas pesam muito.",
    },
    dicas: [
      { titulo: "Some todas as parcelas", texto: "Quanto do seu salário do mês que vem já está comprometido? Faça essa conta." },
      { titulo: "Prefira à vista com desconto", texto: "Se tem desconto à vista e você tem o dinheiro, quase sempre vale mais a pena." },
      { titulo: "Crie um teto de parcelas", texto: "Defina um limite, por exemplo 15% da renda, para o total de parcelas do mês." },
    ],
    fechamento: { titulo: "Parcelas no lugar certo", texto: "O OrganizeFácil distribui cada parcela no mês certo, para você ver o futuro do seu orçamento." },
    gancho: "Quanto do seu próximo salário já está comprometido com parcelas?",
    paragrafo: "Parcelar facilita a compra, mas compromete os próximos meses. No OrganizeFácil cada parcela aparece no mês em que vai cair, e você enxerga o quanto do futuro já está gasto.",
    comentario: "Quantas parcelas você está pagando agora? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Pergunta do dia", titulo: "Você sabe quanto paga de parcelas por mês?", texto: "Some todas hoje. O número pode te surpreender." },
  },
  {
    tema: "Salário que acaba cedo",
    capa: {
      chamada: "Fim do mês",
      titulo: "Seu salário acaba antes do mês?",
      subtitulo: "Três ajustes para o dinheiro durar até o próximo pagamento.",
    },
    dicas: [
      { titulo: "Pague as contas fixas primeiro", texto: "Assim que o salário cair, separe o dinheiro das contas fixas. O resto é o que você pode usar." },
      { titulo: "Divida o restante por semana", texto: "Um valor por semana é mais fácil de controlar do que um valor para o mês inteiro." },
      { titulo: "Evite gastar no começo", texto: "As compras por impulso costumam se concentrar nos primeiros dias depois do pagamento." },
    ],
    fechamento: { titulo: "Saiba quanto ainda pode gastar", texto: "No OrganizeFácil você vê o saldo previsto do mês, já descontando as contas que vão vencer." },
    gancho: "Dia 15 e o salário já acabou? Você não está sozinho.",
    paragrafo: "Quase sempre o problema não é ganhar pouco, é não saber quanto ainda pode gastar. Com o OrganizeFácil você vê as contas que vão vencer e o quanto realmente sobra.",
    comentario: "Em que dia do mês o seu salário costuma acabar? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Dica rápida", titulo: "Divida o que sobra por semana", texto: "Controlar 4 valores pequenos é mais fácil do que 1 valor grande." },
  },
  {
    tema: "Finanças a dois",
    capa: {
      chamada: "Casal",
      titulo: "Como organizar o dinheiro a dois",
      subtitulo: "Conversa de dinheiro sem briga é possível.",
    },
    dicas: [
      { titulo: "Coloquem tudo na mesa", texto: "Renda, dívidas e gastos de cada um. Sem segredo fica mais fácil planejar." },
      { titulo: "Decidam o modelo", texto: "Tudo junto, tudo separado ou proporcional à renda. O certo é o que funciona para vocês." },
      { titulo: "Tenham metas em comum", texto: "Viagem, casa ou reserva: um objetivo juntos dá sentido para economizar." },
    ],
    fechamento: { titulo: "Um painel para a casa", texto: "Registre as contas da casa no OrganizeFácil e acompanhem juntos para onde vai o dinheiro." },
    gancho: "Dinheiro é motivo de briga aí na sua casa?",
    paragrafo: "Organizar as finanças a dois começa com transparência e um plano em comum. No OrganizeFácil vocês registram os gastos da casa, criam metas juntos e acompanham o mês sem discussão.",
    comentario: "Marca aqui quem divide as contas com você 👇 E comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Para o casal", titulo: "Marquem uma conversa de 15 minutos sobre dinheiro", texto: "Uma vez por mês, sem julgamento. Faz toda a diferença." },
  },
  {
    tema: "Importar extrato",
    capa: {
      chamada: "Praticidade",
      titulo: "Organizar sem digitar gasto por gasto",
      subtitulo: "Importe o extrato do banco e ganhe tempo.",
    },
    dicas: [
      { titulo: "Baixe o extrato", texto: "No app ou site do seu banco, exporte o extrato em OFX ou CSV." },
      { titulo: "Importe de uma vez", texto: "Em vez de digitar dezenas de lançamentos, traga o mês inteiro em poucos cliques." },
      { titulo: "Só confira as categorias", texto: "Depois é só revisar se cada gasto está na categoria certa." },
    ],
    fechamento: { titulo: "Sem senha do banco", texto: "O OrganizeFácil importa o arquivo do extrato. Você nunca precisa informar a senha do banco." },
    gancho: "Você desiste de organizar porque dá trabalho anotar tudo?",
    paragrafo: "Anotar gasto por gasto cansa mesmo. Por isso o OrganizeFácil importa o extrato do banco em OFX ou CSV, sem pedir a senha do banco, e você só confere as categorias.",
    comentario: "Você prefere anotar na hora ou importar o extrato? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Você sabia?", titulo: "Dá para importar o extrato do banco", texto: "Em OFX ou CSV, sem informar a senha do banco." },
  },
  {
    tema: "Contas em dia",
    capa: {
      chamada: "Agenda",
      titulo: "Pare de pagar juros por esquecimento",
      subtitulo: "Conta atrasada é dinheiro jogado fora.",
    },
    dicas: [
      { titulo: "Liste os vencimentos", texto: "Coloque todas as contas do mês num só lugar, com o dia de cada uma." },
      { titulo: "Concentre as datas", texto: "Peça para mudar o vencimento das contas para perto do dia do pagamento." },
      { titulo: "Revise toda semana", texto: "Uma olhada no domingo mostra o que vence nos próximos dias." },
    ],
    fechamento: { titulo: "Agenda de contas", texto: "No OrganizeFácil as contas a pagar e a receber ficam num calendário, com as atrasadas em destaque." },
    gancho: "Quanto você já pagou de multa por esquecer uma conta?",
    paragrafo: "Multa e juros de atraso são o gasto mais inútil que existe. Com a agenda do OrganizeFácil você vê o que vence a cada dia e o que está atrasado fica em destaque.",
    comentario: "Qual conta você mais esquece de pagar? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Lembrete", titulo: "O que vence esta semana?", texto: "Tire 2 minutos hoje para conferir seus vencimentos." },
  },
  {
    tema: "Economizar no mercado",
    capa: {
      chamada: "Dia a dia",
      titulo: "Como gastar menos no mercado",
      subtitulo: "A categoria que mais pesa em muitas casas.",
    },
    dicas: [
      { titulo: "Vá com lista", texto: "Quem compra sem lista leva mais coisas que não precisa." },
      { titulo: "Não vá com fome", texto: "Parece bobagem, mas fome aumenta as compras por impulso." },
      { titulo: "Compare o preço por quilo", texto: "A embalagem maior nem sempre é a mais barata. Olhe o preço por unidade." },
    ],
    fechamento: { titulo: "Limite para o mercado", texto: "Defina um orçamento de mercado no OrganizeFácil e veja quanto ainda pode gastar no mês." },
    gancho: "Você sabe quanto gasta de mercado por mês?",
    paragrafo: "O mercado é uma das categorias que mais pesam no orçamento, e pequenas mudanças fazem diferença. No OrganizeFácil você define um limite e acompanha quanto já gastou.",
    comentario: "Qual é a sua melhor dica para economizar no mercado? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Dica rápida", titulo: "Lista de mercado na mão", texto: "E nada de ir com fome. Seu bolso agradece." },
  },
  {
    tema: "Delivery",
    capa: {
      chamada: "Hábitos",
      titulo: "O delivery está comendo o seu salário?",
      subtitulo: "Não precisa cortar. Precisa saber quanto gasta.",
    },
    dicas: [
      { titulo: "Some o mês", texto: "Veja no app quantos pedidos você fez e quanto pagou no total." },
      { titulo: "Cuidado com as taxas", texto: "Entrega e serviço podem somar boa parte do valor do pedido." },
      { titulo: "Defina um número de pedidos", texto: "Por exemplo, dois por semana. Assim você aproveita sem culpa." },
    ],
    fechamento: { titulo: "Delivery com limite", texto: "Crie a categoria delivery no OrganizeFácil, defina um teto e acompanhe ao longo do mês." },
    gancho: "Quantos pedidos de delivery você fez este mês?",
    paragrafo: "Delivery é prático e não precisa ser cortado, mas sem controle vira um dos maiores gastos do mês. No OrganizeFácil você define um teto e vê quanto já usou.",
    comentario: "Quantos pedidos você fez esta semana? Sem julgamento 😅 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Desafio", titulo: "Uma semana com metade dos pedidos", texto: "Guarde a diferença e veja quanto sobra." },
  },
  {
    tema: "Dinheiro extra",
    capa: {
      chamada: "Dinheiro extra",
      titulo: "O que fazer com um dinheiro extra",
      subtitulo: "13º, bônus ou restituição: use a seu favor.",
    },
    dicas: [
      { titulo: "Quite dívidas caras", texto: "Se você tem dívida com juros altos, quitar é o melhor rendimento possível." },
      { titulo: "Reforce a reserva", texto: "Sem dívidas, coloque uma parte na reserva de emergência." },
      { titulo: "Separe uma parte para você", texto: "Reserve um pedaço para algo que você quer. Organização também é aproveitar." },
    ],
    fechamento: { titulo: "Dinheiro extra com destino", texto: "Registre a entrada no OrganizeFácil e distribua entre suas metas e dívidas." },
    gancho: "Dinheiro extra caiu na conta. E agora?",
    paragrafo: "Sem um plano, o dinheiro extra some em poucos dias. No OrganizeFácil você registra a entrada e direciona para dívidas, reserva e metas, vendo o resultado de cada escolha.",
    comentario: "O que você faria com um dinheiro extra hoje? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Pergunta do dia", titulo: "Dinheiro extra: quitar, guardar ou gastar?", texto: "O ideal é decidir antes de ele cair na conta." },
  },
  {
    tema: "Contas do começo do ano",
    capa: {
      chamada: "Planejamento",
      titulo: "Prepare-se para as contas de início de ano",
      subtitulo: "Impostos, material escolar e matrículas não precisam ser surpresa.",
    },
    dicas: [
      { titulo: "Liste as contas anuais", texto: "IPVA, IPTU, seguros, matrícula. Anote o valor e o mês de cada uma." },
      { titulo: "Divida por 12", texto: "Guardar um pouco todo mês é muito mais leve do que pagar tudo de uma vez." },
      { titulo: "Veja se vale pagar à vista", texto: "Alguns impostos têm desconto no pagamento à vista. Compare com o parcelado." },
    ],
    fechamento: { titulo: "Nada de surpresa", texto: "Cadastre as contas anuais na agenda do OrganizeFácil e se prepare com antecedência." },
    gancho: "Janeiro chega e as contas chegam junto. Você está preparado?",
    paragrafo: "As contas de início de ano assustam porque chegam todas juntas. Com o OrganizeFácil você coloca cada uma na agenda e se prepara mês a mês.",
    comentario: "Qual conta de começo de ano mais pesa para você? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Dica rápida", titulo: "Conta anual dividida por 12 pesa bem menos", texto: "Comece a separar um pouco todo mês." },
  },
  {
    tema: "Pequenos gastos diários",
    capa: {
      chamada: "Hábitos",
      titulo: "O efeito dos pequenos gastos",
      subtitulo: "R$ 10 por dia parecem nada. Em um ano, são R$ 3.650.",
    },
    dicas: [
      { titulo: "Faça a conta anual", texto: "Multiplique qualquer gasto diário por 365. Ver o número anual muda a decisão." },
      { titulo: "Escolha o que vale a pena", texto: "Não é cortar tudo. É manter o que te faz bem e cortar o automático." },
      { titulo: "Redirecione a economia", texto: "O que você deixar de gastar, mande direto para uma meta." },
    ],
    fechamento: { titulo: "Cada gasto conta", texto: "No OrganizeFácil você vê quanto cada hábito pesa no mês e no ano." },
    gancho: "Já fez a conta de quanto custa o seu cafezinho por ano?",
    paragrafo: "Os pequenos gastos diários parecem inofensivos, mas somados viram um valor grande. Com o OrganizeFácil você enxerga esses hábitos e escolhe quais valem a pena.",
    comentario: "Qual pequeno gasto diário você não abre mão? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Faça a conta", titulo: "R$ 10 por dia = R$ 3.650 por ano", texto: "Qual pequeno gasto seu vale a pena repensar?" },
  },
  {
    tema: "Hábito de registrar",
    capa: {
      chamada: "Rotina",
      titulo: "Organizar as finanças em 2 minutos por dia",
      subtitulo: "Não precisa de horas. Precisa de constância.",
    },
    dicas: [
      { titulo: "Escolha um horário", texto: "Depois do almoço ou antes de dormir. Ligue o hábito a algo que você já faz." },
      { titulo: "Registre o dia", texto: "Anote os gastos do dia enquanto você ainda lembra de todos." },
      { titulo: "Olhe o saldo", texto: "Termine vendo quanto ainda pode gastar no mês. Leva segundos." },
    ],
    fechamento: { titulo: "Rápido de verdade", texto: "O OrganizeFácil foi feito para lançar um gasto em segundos, no celular ou no computador." },
    gancho: "Acha que organizar dinheiro toma muito tempo?",
    paragrafo: "Dois minutos por dia bastam quando a ferramenta é simples. No OrganizeFácil você registra os gastos em segundos e já vê como está o mês.",
    comentario: "Qual seria o melhor horário para você? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Mini hábito", titulo: "2 minutos por dia", texto: "Registre os gastos de hoje antes de dormir." },
  },
  {
    tema: "Compra por impulso",
    capa: {
      chamada: "Consumo",
      titulo: "Querer ou precisar?",
      subtitulo: "Uma regra simples para evitar compras por impulso.",
    },
    dicas: [
      { titulo: "Espere 48 horas", texto: "Viu algo que quer muito? Espere dois dias. Se ainda fizer sentido, compre." },
      { titulo: "Converta em horas de trabalho", texto: "Quantas horas você trabalha para pagar isso? A resposta ajuda a decidir." },
      { titulo: "Tire o cartão salvo", texto: "Comprar com um clique facilita demais o impulso. Um passo a mais já ajuda." },
    ],
    fechamento: { titulo: "Veja o efeito no mês", texto: "No OrganizeFácil você sabe quanto ainda pode gastar antes de decidir a compra." },
    gancho: "Quantas coisas você comprou no impulso e nem usou?",
    paragrafo: "Compra por impulso é uma das maiores vilãs do orçamento. Com o OrganizeFácil você vê, antes de comprar, quanto ainda cabe no mês.",
    comentario: "Qual foi sua última compra por impulso? 😅 Conta aqui 👇 E comenta ORGANIZA para receber o link.",
    story: { chamada: "Regra das 48 horas", titulo: "Quer muito? Espere 2 dias", texto: "Se ainda fizer sentido depois, aí sim compre." },
  },
  {
    tema: "Renda extra",
    capa: {
      chamada: "Renda",
      titulo: "Tem renda extra? Organize separado",
      subtitulo: "Freela, vendas ou bicos: não deixe esse dinheiro se misturar.",
    },
    dicas: [
      { titulo: "Registre cada entrada", texto: "Anote toda renda extra, mesmo as pequenas. Você vai se surpreender com o total." },
      { titulo: "Separe os custos", texto: "Se a renda extra tem gastos, como material ou transporte, registre também." },
      { titulo: "Dê um destino", texto: "Use a renda extra para uma meta específica e veja ela crescer." },
    ],
    fechamento: { titulo: "Cada real no lugar certo", texto: "No OrganizeFácil você registra receitas por categoria e vê quanto a renda extra rende no mês." },
    gancho: "Sua renda extra some no meio das contas?",
    paragrafo: "Quando a renda extra se mistura com o salário, ela desaparece. No OrganizeFácil você registra cada entrada por categoria e direciona para uma meta.",
    comentario: "Você tem alguma renda extra hoje? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Dica rápida", titulo: "Renda extra com destino certo", texto: "Escolha uma meta só para ela e veja crescer." },
  },
  {
    tema: "Revisão do mês",
    capa: {
      chamada: "Fechamento do mês",
      titulo: "Revise o mês em 10 minutos",
      subtitulo: "O hábito que separa quem organiza de quem só anota.",
    },
    dicas: [
      { titulo: "Compare com o planejado", texto: "Em quais categorias você ficou dentro e em quais estourou?" },
      { titulo: "Encontre o vilão", texto: "Qual foi o gasto que mais fugiu do controle? Ele é o foco do próximo mês." },
      { titulo: "Ajuste o próximo mês", texto: "Com base no que aconteceu, ajuste os limites. Orçamento é vivo." },
    ],
    fechamento: { titulo: "Relatório pronto", texto: "Todo mês o OrganizeFácil gera uma planilha completa e um resumo em PDF para você revisar." },
    gancho: "Você revisa suas finanças no fim do mês?",
    paragrafo: "Registrar é o começo, revisar é o que muda o resultado. O OrganizeFácil gera todo mês uma planilha e um resumo em PDF para você ver o que funcionou e ajustar.",
    comentario: "Qual foi o seu maior gasto do mês passado? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Lembrete", titulo: "Reserve 10 minutos para revisar o mês", texto: "Onde você foi bem? Onde dá para ajustar?" },
  },
  {
    tema: "Evolução do patrimônio",
    capa: {
      chamada: "Evolução",
      titulo: "Você está mais rico do que no ano passado?",
      subtitulo: "Acompanhar a evolução motiva a continuar.",
    },
    dicas: [
      { titulo: "Some o que você tem", texto: "Saldo em conta, poupança, investimentos. Esse é o seu patrimônio." },
      { titulo: "Desconte as dívidas", texto: "Patrimônio de verdade é o que você tem menos o que você deve." },
      { titulo: "Compare mês a mês", texto: "Subiu? Ótimo. Caiu? Entenda o porquê e ajuste." },
    ],
    fechamento: { titulo: "Minha evolução", texto: "No OrganizeFácil você vê o seu patrimônio e a sua economia mês a mês, com conquistas pelo caminho." },
    gancho: "Seu dinheiro cresceu ou diminuiu este ano?",
    paragrafo: "Sem acompanhar, fica impossível saber se você está avançando. No OrganizeFácil você vê a evolução do patrimônio mês a mês e comemora cada conquista.",
    comentario: "Você acompanha seu patrimônio? Responde com 👍 ou 👎. E comenta ORGANIZA para receber o link.",
    story: { chamada: "Reflexão", titulo: "Patrimônio = o que você tem − o que você deve", texto: "Você sabe o seu número hoje?" },
  },
  {
    tema: "Juros que mais pesam",
    capa: {
      chamada: "Cuidado",
      titulo: "Rotativo e cheque especial: fuja deles",
      subtitulo: "Os juros que transformam pouco em muito.",
    },
    dicas: [
      { titulo: "Nunca pague só o mínimo", texto: "O restante da fatura entra no rotativo, um dos juros mais altos do país." },
      { titulo: "Cheque especial não é salário", texto: "Se você usa todo mês, ele virou dívida. Troque por um crédito mais barato." },
      { titulo: "Busque alternativas", texto: "Parcelar a fatura ou pegar um empréstimo com juros menores costuma sair mais barato." },
    ],
    fechamento: { titulo: "Antecipe o aperto", texto: "Com o saldo previsto do OrganizeFácil você vê o aperto chegando antes de cair no rotativo." },
    gancho: "Você já pagou só o mínimo da fatura?",
    paragrafo: "Rotativo do cartão e cheque especial estão entre os juros mais altos do mercado. No OrganizeFácil você enxerga o saldo previsto do mês e se antecipa antes de precisar deles.",
    comentario: "Salva este post para lembrar 📌 E comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Alerta", titulo: "Pagar só o mínimo da fatura sai caro", texto: "O restante entra no rotativo, um dos juros mais altos do país." },
  },
  {
    tema: "Viagem planejada",
    capa: {
      chamada: "Metas",
      titulo: "Como juntar dinheiro para viajar",
      subtitulo: "Viajar sem voltar endividado.",
    },
    dicas: [
      { titulo: "Calcule o custo total", texto: "Passagem, hospedagem, alimentação e passeios. Some tudo com uma folga." },
      { titulo: "Divida pelos meses", texto: "Faltam 8 meses? Divida o total por 8. Esse é o valor mensal." },
      { titulo: "Guarde antes de gastar", texto: "Separe o valor da viagem assim que o salário cair." },
    ],
    fechamento: { titulo: "Meta da viagem", texto: "Crie a meta no OrganizeFácil e acompanhe quanto falta para fazer as malas." },
    gancho: "Qual é a próxima viagem dos seus sonhos?",
    paragrafo: "Viajar parcelado tira a graça na volta. Com a meta de viagem do OrganizeFácil você junta o dinheiro antes e acompanha quanto falta.",
    comentario: "Para onde você quer viajar? Escreve aqui ✈️ E comenta ORGANIZA para receber o link.",
    story: { chamada: "Pergunta do dia", titulo: "Para onde você viajaria com a reserva pronta?", texto: "Transforme esse destino numa meta com data." },
  },
  {
    tema: "Pix e gastos rápidos",
    capa: {
      chamada: "Dia a dia",
      titulo: "O Pix facilitou. E o controle?",
      subtitulo: "Pagar ficou fácil demais. Organizar precisa acompanhar.",
    },
    dicas: [
      { titulo: "Pix também é gasto", texto: "Como o dinheiro sai na hora, a gente esquece de anotar. Registre todos." },
      { titulo: "Descreva o motivo", texto: "\"Pix para João\" não diz nada daqui a um mês. Anote para que foi." },
      { titulo: "Revise o extrato", texto: "Uma vez por semana, confira os Pix enviados no extrato do banco." },
    ],
    fechamento: { titulo: "Nenhum Pix esquecido", texto: "Importe o extrato no OrganizeFácil e cada Pix aparece no mês, pronto para ganhar uma categoria." },
    gancho: "Quantos Pix você fez esta semana sem perceber?",
    paragrafo: "O Pix é ótimo, mas como o dinheiro sai na hora, é fácil perder a conta. No OrganizeFácil você importa o extrato e nenhum Pix fica sem categoria.",
    comentario: "Você anota os seus Pix? 👇 Comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Dica rápida", titulo: "Todo Pix enviado é um gasto", texto: "Confira os da semana no extrato hoje." },
  },
  {
    tema: "Erros comuns",
    capa: {
      chamada: "Organização",
      titulo: "3 erros de quem tenta se organizar",
      subtitulo: "E como evitar cada um deles.",
    },
    dicas: [
      { titulo: "Querer mudar tudo de uma vez", texto: "Comece por um hábito só. Quando ele estiver firme, adicione outro." },
      { titulo: "Planilha complicada demais", texto: "Se dá trabalho, você abandona. Use algo simples que você abre todo dia." },
      { titulo: "Desistir no primeiro deslize", texto: "Estourou o orçamento? Faz parte. Ajuste e siga no mês seguinte." },
    ],
    fechamento: { titulo: "Simples de usar", texto: "O OrganizeFácil foi feito para ser simples: lançamentos rápidos e tudo num painel só." },
    gancho: "Já tentou se organizar e desistiu? Talvez tenha sido um destes erros.",
    paragrafo: "Organizar as finanças não precisa ser complicado. O OrganizeFácil junta lançamentos, cartões, orçamento e metas num lugar só, de um jeito simples de manter.",
    comentario: "Qual desses erros você já cometeu? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Lembrete", titulo: "Estourou o orçamento? Faz parte", texto: "Ajuste e siga. Constância vale mais que perfeição." },
  },
  {
    tema: "Começar do zero",
    capa: {
      chamada: "Primeiros passos",
      titulo: "Comece a organizar hoje em 3 passos",
      subtitulo: "Não precisa esperar segunda-feira nem o mês que vem.",
    },
    dicas: [
      { titulo: "Cadastre suas contas", texto: "Conta corrente, poupança e carteira, com o saldo de hoje." },
      { titulo: "Lance ou importe o mês", texto: "Registre os gastos do mês ou importe o extrato do banco." },
      { titulo: "Defina um limite", texto: "Escolha uma categoria para controlar primeiro e defina um teto." },
    ],
    fechamento: { titulo: "Leva um minuto", texto: "Crie sua conta no OrganizeFácil sem cartão e teste tudo por 7 dias." },
    gancho: "Está esperando o momento certo para organizar suas finanças?",
    paragrafo: "O melhor momento é hoje. No OrganizeFácil você cria a conta em um minuto, sem cartão, e em três passos já enxerga o seu mês.",
    comentario: "Bora começar hoje? Comenta ORGANIZA que eu te mando o link 💚",
    story: { chamada: "Comece hoje", titulo: "Um minuto para criar sua conta", texto: "7 dias grátis, sem cartão." },
  },
  {
    tema: "Categorias que mais pesam",
    capa: {
      chamada: "Diagnóstico",
      titulo: "Descubra a categoria que mais pesa",
      subtitulo: "Cortar no lugar certo dá mais resultado.",
    },
    dicas: [
      { titulo: "Ordene do maior para o menor", texto: "Veja as categorias do mês da que mais gastou para a que menos gastou." },
      { titulo: "Foque nas três primeiras", texto: "Normalmente elas concentram a maior parte dos gastos variáveis." },
      { titulo: "Reduza 10%", texto: "Uma redução pequena na categoria certa rende mais do que cortar várias pequenas." },
    ],
    fechamento: { titulo: "Gráfico por categoria", texto: "No OrganizeFácil você vê de cara quais categorias mais pesaram no mês." },
    gancho: "Se tivesse que cortar um gasto hoje, você saberia qual?",
    paragrafo: "Cortar sem saber onde está o problema não funciona. No OrganizeFácil você vê as categorias que mais pesam e foca onde faz diferença.",
    comentario: "Qual categoria mais pesa aí? 👇 Comenta ORGANIZA para receber o link.",
    story: { chamada: "Pergunta do dia", titulo: "Qual categoria mais pesou no seu mês?", texto: "Ela é o seu foco para o próximo." },
  },
  {
    tema: "Planejar o ano",
    capa: {
      chamada: "Ano novo",
      titulo: "Seu plano financeiro para o próximo ano",
      subtitulo: "Promessa de ano novo com plano de verdade.",
    },
    dicas: [
      { titulo: "Escolha até 3 metas", texto: "Poucas metas claras funcionam melhor do que uma lista enorme." },
      { titulo: "Coloque valor e prazo", texto: "Cada meta precisa de quanto e até quando. Senão vira só desejo." },
      { titulo: "Revise todo mês", texto: "Um check-in mensal mantém as metas vivas o ano inteiro." },
    ],
    fechamento: { titulo: "Metas o ano todo", texto: "Cadastre as metas no OrganizeFácil e acompanhe o progresso mês a mês." },
    gancho: "Qual é a sua meta financeira para o próximo ano?",
    paragrafo: "Promessa sem plano não passa de fevereiro. No OrganizeFácil você define as metas com valor e prazo e acompanha cada mês até cumprir.",
    comentario: "Escreve aqui a sua meta para o próximo ano 👇 E comenta ORGANIZA que eu te mando o link.",
    story: { chamada: "Planejamento", titulo: "Escolha 3 metas para o próximo ano", texto: "Com valor e prazo, para sair do papel." },
  },
];

export const legendaDoDia = (dia: DiaDeConteudo) =>
  [
    dia.gancho,
    dia.paragrafo,
    "Arraste pro lado 👉",
    `Comenta ${PALAVRA_CHAVE} que eu te mando o link no direct.`,
    "7 dias grátis, sem cartão. Link na bio.",
    HASHTAGS,
  ].join("\n\n");

/** Quantas telas o carrossel tem: capa, três dicas e o fechamento. */
export const TELAS_DO_CARROSSEL = 5;

export const diaPorIndice = (indice: number) => DIAS[((indice % DIAS.length) + DIAS.length) % DIAS.length];
