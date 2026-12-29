// Migalha: todos os números do jogo estão aqui. Tempos em segundos, preços em moedas.
module.exports={
 // Modo de teste (npm run bakery:fast): divide todos os tempos por este valor
 fastFactor:10,
 start:{coins:0,slots:2},
 // Níveis: passar do nível n ao seguinte custa n × step de experiência e dá (nível novo) × reward moedas
 levels:{step:10,reward:10},
 // Encomendas: um cliente de cada vez, sem prazo. bonus: quanto paga em relação à venda normal ·
 // xp: experiência extra, em parte da que o pão já dá · wait: segundos até ao próximo cliente · refused: o mesmo, depois de recusar
 // Tamanho: min unidades, mais uma a cada `every` níveis, até max
 orders:{bonus:1.5,xp:.5,wait:45,refused:120,min:2,every:2,max:6},
 // Melhorias, uma lista por passo: preço e nível mínimo.
 // oven.faster: parte do tempo de forno que cada passo tira · pantry.room: espaço a mais · pantry.faster: tempo a menos entre ingredientes
 upgrades:{
  oven:{prices:[300,600,900],levels:[3,5,7],faster:.1},
  pantry:{prices:[250,500,750],levels:[2,4,6],room:.5,faster:.15}},
 // Lugar extra da fila: é a meta desta fase
 slot:{price:200,max:3},
 // every: segundos até chegar mais um · max: limite da despensa · start: quantidade no início
 ingredients:{
  wheat:{every:24,max:12,start:6},
  corn:{every:100,max:6,start:2},
  egg:{every:120,max:6,start:2}},
 // unlock: preço da receita; sem unlock, já se sabe no início. Compram-se por esta ordem
 // level: nível mínimo para a comprar · xp: experiência ao recolher
 // Regra dos preços: quanto mais demora, mais rende por minuto (moedas e experiência); test/bakery.js confirma-o
 products:{
  bread:{needs:{wheat:3},time:60,price:20,xp:2},
  cornbread:{needs:{corn:2,egg:2},time:300,price:120,xp:12},
  cookie:{needs:{wheat:2,egg:1},time:180,price:66,xp:7,unlock:150,level:2},
  muffin:{needs:{wheat:2,corn:1,egg:2},time:480,price:216,xp:22,unlock:400,level:4}}
};
