-- Melhorias do submarino. Values[n] = valor no nível n. Costs[n] = preço para CHEGAR no nível n.

local Upgrades = {}

Upgrades.Order = { "Oxygen", "Hull", "Engine", "Cargo", "Lamp" }

Upgrades.Defs = {
	Oxygen = {
		Name = "Tanque de Oxigênio",
		Icon = "🫧",
		Description = "Mais tempo debaixo d'água.",
		Unit = "s",
		Values = { 45, 60, 80, 105, 135, 170, 210, 260 },
		Costs = { 0, 120, 450, 1300, 3500, 9000, 22000, 60000 },
	},
	Hull = {
		Name = "Casco Reforçado",
		Icon = "🛡️",
		Description = "Aguenta mais pressão. Mergulhe mais fundo!",
		Unit = " m",
		Values = { 180, 420, 820, 1320, 2020, 2650 },
		Costs = { 0, 300, 1800, 8000, 35000, 140000 },
	},
	Engine = {
		Name = "Motor Turbo",
		Icon = "⚙️",
		Description = "Desça e suba mais rápido.",
		Unit = " m/s",
		Values = { 22, 28, 35, 43, 52, 62, 75 },
		Costs = { 0, 150, 650, 2200, 7000, 20000, 55000 },
	},
	Cargo = {
		Name = "Porão de Carga",
		Icon = "📦",
		Description = "Carregue mais criaturas por mergulho.",
		Unit = "",
		Values = { 5, 8, 12, 17, 24, 32, 45 },
		Costs = { 0, 100, 550, 2000, 6500, 21000, 65000 },
	},
	Lamp = {
		Name = "Holofote",
		Icon = "🔦",
		Description = "Ilumina mais longe na escuridão.",
		Unit = " m",
		Values = { 45, 65, 90, 120, 160 },
		Costs = { 0, 350, 3000, 16000, 70000 },
	},
}

function Upgrades.MaxLevel(id: string): number
	return #Upgrades.Defs[id].Values
end

function Upgrades.GetValue(id: string, level: number): number
	local def = Upgrades.Defs[id]
	return def.Values[math.clamp(level, 1, #def.Values)]
end

-- Preço para subir do nível `level` para `level + 1`. nil = já está no máximo.
function Upgrades.GetNextCost(id: string, level: number): number?
	return Upgrades.Defs[id].Costs[level + 1]
end

return Upgrades
