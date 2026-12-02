-- Mutações: variações raras de qualquer criatura que multiplicam o valor.
-- A chance é rolada quando a criatura nasce, então dá pra VER a mutação antes de capturar.

local Mutations = {}

-- Da mais rara para a mais comum (ordem em que a rolagem acontece).
Mutations.Order = { "Cristal", "Fantasma", "Dourada", "Brilhante" }

Mutations.Defs = {
	Brilhante = {
		Name = "Brilhante",
		Chance = 1 / 12,
		Multiplier = 3,
		Color = Color3.fromRGB(255, 250, 170),
	},
	Dourada = {
		Name = "Dourada",
		Chance = 1 / 60,
		Multiplier = 8,
		Color = Color3.fromRGB(255, 196, 40),
	},
	Fantasma = {
		Name = "Fantasma",
		Chance = 1 / 250,
		Multiplier = 25,
		Color = Color3.fromRGB(190, 215, 255),
	},
	Cristal = {
		Name = "Cristal",
		Chance = 1 / 1200,
		Multiplier = 100,
		Color = Color3.fromRGB(130, 255, 255),
	},
}

function Mutations.Roll(rng: Random, luck: number): string?
	for _, id in Mutations.Order do
		if rng:NextNumber() < Mutations.Defs[id].Chance * luck then
			return id
		end
	end
	return nil
end

function Mutations.Multiplier(id: string?): number
	if id and Mutations.Defs[id] then
		return Mutations.Defs[id].Multiplier
	end
	return 1
end

return Mutations
