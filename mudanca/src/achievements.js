// Conquistas: cada uma paga um bônus na carteira.
// `stat`/`goal`: conquistas de contador (mostram o progresso na lista).
export const ACHIEVEMENTS = [
  { id: 'primeira', name: 'Carteira assinada', desc: 'Entregue o primeiro móvel.', reward: 300 },
  { id: 'semqueda', name: 'Pé no chão', desc: 'Entregue sem nenhuma queda.', reward: 1500 },
  { id: 'intacto', name: 'Nem um arranhão', desc: 'Entregue com 100% inteiro.', reward: 2000 },
  { id: 'rapido', name: 'Expresso', desc: 'Entregue em menos de 3 minutos.', reward: 1500 },
  { id: 'piano', name: 'Concerto no morro', desc: 'Entregue o piano.', reward: 1000 },
  { id: 'pianosolo', name: 'Braço de ferro', desc: 'Entregue o piano sozinho.', reward: 3000 },
  { id: 'aquario', name: 'Peixinho feliz', desc: 'Entregue o aquário com mais de 80%.', reward: 1500 },
  { id: 'louca', name: 'Louça da vó', desc: 'Entregue as 8 peças da louça inteiras.', reward: 2500 },
  { id: 'gato', name: 'Pastor de gato', desc: 'Pegue o gato fujão 3 vezes na mesma subida.', reward: 1500 },
  { id: 'semporta', name: 'Cadê a porta?', desc: 'Entregue o guarda-roupa sem nenhuma porta.', reward: 800 },
  { id: 'tv', name: 'Fora do ar', desc: 'Entregue a TV de tubo com mais de 50%.', reward: 1200 },
  { id: 'todos', name: 'Faz-tudo', desc: 'Entregue os 9 móveis.', reward: 5000, stat: 'kinds', goal: 9 },
  { id: 'diario', name: 'Bati o ponto', desc: 'Complete um desafio do dia.', reward: 1000 },
  { id: 'queda10', name: 'Paraquedista', desc: 'Caia mais de 10 m de uma vez.', reward: 500 },
  { id: 'queda20', name: 'Lá de cima', desc: 'Caia mais de 20 m de uma vez.', reward: 1000 },
  { id: 'farofa', name: 'Farofeiro', desc: 'Transforme um móvel em farofa.', reward: 200 },
  { id: 'natrave', name: 'Na trave', desc: 'Perca tudo no último trecho.', reward: 500 },
  { id: 'caramelo', name: 'Amigo do caramelo', desc: 'Seja derrubado pelo cachorro 10 vezes.', reward: 500, stat: 'dog', goal: 10 },
  { id: 'melancia', name: 'O Tonho tá bravo', desc: 'Leve 10 melançadas.', reward: 500, stat: 'melon', goal: 10 },
  { id: 'patrao', name: 'Patrão', desc: 'Ganhe R$ 30.000 no total.', reward: 3000, stat: 'earned', goal: 30000 },
];

export const achById = (id) => ACHIEVEMENTS.find((a) => a.id === id);

// Progresso de uma conquista de contador (0..1) com os dados salvos.
export function achProgress(a, save) {
  if (!a.stat) return null;
  const v = a.stat === 'earned' ? save.earned : a.stat === 'kinds' ? Object.keys(save.delivered).length : save.stats[a.stat] || 0;
  return { value: Math.min(v, a.goal), goal: a.goal };
}
