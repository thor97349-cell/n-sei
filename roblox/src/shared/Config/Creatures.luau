-- Todas as criaturas do jogo.
-- Shape = formato do modelo provisório feito de peças (até você trocar por modelos do Blender).
-- Para usar um modelo seu: coloque um Model com o mesmo nome do Id em
-- ReplicatedStorage > Assets > Creatures, com PrimaryPart definido e virado para -Z (frente).

local Creatures = {}

Creatures.Rarities = {
	Comum = { Order = 1, Color = Color3.fromRGB(200, 205, 215), CatchTime = 0.35 },
	Incomum = { Order = 2, Color = Color3.fromRGB(90, 225, 110), CatchTime = 0.6 },
	Raro = { Order = 3, Color = Color3.fromRGB(70, 155, 255), CatchTime = 1 },
	["Épico"] = { Order = 4, Color = Color3.fromRGB(185, 95, 255), CatchTime = 1.5 },
	["Lendário"] = { Order = 5, Color = Color3.fromRGB(255, 170, 40), CatchTime = 2.2 },
	["Mítico"] = { Order = 6, Color = Color3.fromRGB(255, 70, 140), CatchTime = 3 },
}

local function c(r, g, b)
	return Color3.fromRGB(r, g, b)
end

Creatures.List = {
	-- RECIFE RASO (0–150 m)
	{ Id = "PeixeBolha", Name = "Peixe-Bolha", Zone = "Recife", Rarity = "Comum", Value = 4, Weight = 60, Shape = "fish", Color = c(255, 200, 60), Size = 1.1, Speed = 7 },
	{ Id = "CaranguejoCoral", Name = "Caranguejo-Coral", Zone = "Recife", Rarity = "Incomum", Value = 11, Weight = 26, Shape = "crab", Color = c(255, 95, 70), Size = 1, Speed = 4 },
	{ Id = "PeixeListrado", Name = "Peixe-Listrado", Zone = "Recife", Rarity = "Incomum", Value = 13, Weight = 22, Shape = "fish", Color = c(255, 130, 40), Size = 1.3, Speed = 9 },
	{ Id = "EstrelaSaltitante", Name = "Estrela-Saltitante", Zone = "Recife", Rarity = "Raro", Value = 35, Weight = 9, Shape = "star", Color = c(255, 110, 160), Size = 1.2, Speed = 5 },

	-- FLORESTA DE KELP (150–400 m)
	{ Id = "EnguiaFita", Name = "Enguia-Fita", Zone = "Kelp", Rarity = "Comum", Value = 18, Weight = 55, Shape = "eel", Color = c(130, 210, 90), Size = 1, Speed = 9 },
	{ Id = "PolvoMusgo", Name = "Polvo-Musgo", Zone = "Kelp", Rarity = "Incomum", Value = 42, Weight = 28, Shape = "squid", Color = c(120, 150, 70), Size = 1.2, Speed = 6 },
	{ Id = "RaiaPintada", Name = "Raia-Pintada", Zone = "Kelp", Rarity = "Raro", Value = 110, Weight = 12, Shape = "ray", Color = c(90, 145, 210), Size = 1.3, Speed = 8 },
	{ Id = "TartarugaAncia", Name = "Tartaruga-Anciã", Zone = "Kelp", Rarity = "Épico", Value = 380, Weight = 4, Shape = "turtle", Color = c(95, 135, 85), Size = 1.6, Speed = 4 },

	-- ZONA DO CREPÚSCULO (400–800 m)
	{ Id = "LanternaAzul", Name = "Peixe-Lanterna-Azul", Zone = "Crepusculo", Rarity = "Comum", Value = 65, Weight = 55, Shape = "angler", Color = c(45, 85, 165), Size = 1.1, Speed = 7, Glow = c(120, 200, 255) },
	{ Id = "LulaDeVidro", Name = "Lula-de-Vidro", Zone = "Crepusculo", Rarity = "Incomum", Value = 150, Weight = 28, Shape = "squid", Color = c(175, 225, 255), Size = 1.2, Speed = 8, Glass = true },
	{ Id = "RaiaSombra", Name = "Raia-Sombra", Zone = "Crepusculo", Rarity = "Raro", Value = 420, Weight = 12, Shape = "ray", Color = c(40, 40, 70), Size = 1.7, Speed = 9 },
	{ Id = "MedusaAurora", Name = "Medusa-Aurora", Zone = "Crepusculo", Rarity = "Épico", Value = 950, Weight = 4, Shape = "jelly", Color = c(120, 255, 200), Size = 1.4, Speed = 3, Glow = c(120, 255, 200) },
	{ Id = "EnguiaRubi", Name = "Enguia-Rubi", Zone = "Crepusculo", Rarity = "Lendário", Value = 2400, Weight = 0, EventOnly = "MareVermelha", EventWeight = 12, Shape = "eel", Color = c(230, 20, 55), Size = 1.5, Speed = 11, Glow = c(255, 40, 70) },

	-- ZONA DA MEIA-NOITE (800–1300 m)
	{ Id = "BocaDeAbismo", Name = "Boca-de-Abismo", Zone = "MeiaNoite", Rarity = "Comum", Value = 280, Weight = 55, Shape = "angler", Color = c(60, 30, 40), Size = 1.4, Speed = 6, Glow = c(255, 230, 120) },
	{ Id = "MedusaCoroa", Name = "Medusa-Coroa", Zone = "MeiaNoite", Rarity = "Incomum", Value = 640, Weight = 28, Shape = "jelly", Color = c(255, 120, 220), Size = 1.3, Speed = 3, Glow = c(255, 120, 220) },
	{ Id = "SerpenteEletrica", Name = "Serpente-Elétrica", Zone = "MeiaNoite", Rarity = "Épico", Value = 2700, Weight = 6, Shape = "eel", Color = c(70, 190, 255), Size = 1.6, Speed = 12, Glow = c(90, 220, 255) },
	{ Id = "LulaTita", Name = "Lula-Titã", Zone = "MeiaNoite", Rarity = "Lendário", Value = 7200, Weight = 1.5, Shape = "squid", Color = c(200, 40, 45), Size = 2.6, Speed = 6 },

	-- O ABISMO (1300–2000 m)
	{ Id = "OlhoErrante", Name = "Olho-Errante", Zone = "Abismo", Rarity = "Comum", Value = 1150, Weight = 55, Shape = "eye", Color = c(255, 70, 90), Size = 1.2, Speed = 5 },
	{ Id = "CaranguejoTita", Name = "Caranguejo-Titã", Zone = "Abismo", Rarity = "Raro", Value = 4300, Weight = 15, Shape = "crab", Color = c(125, 120, 145), Size = 2.3, Speed = 4 },
	{ Id = "RaiaEspectral", Name = "Raia-Espectral", Zone = "Abismo", Rarity = "Épico", Value = 9500, Weight = 6, Shape = "ray", Color = c(205, 205, 255), Size = 2, Speed = 10, Glass = true },
	{ Id = "LeviataBebe", Name = "Leviatã-Bebê", Zone = "Abismo", Rarity = "Lendário", Value = 27000, Weight = 2, Shape = "eel", Color = c(40, 60, 95), Size = 2.8, Speed = 9, Glow = c(255, 90, 60) },

	-- A FENDA CRISTALINA (2000–2600 m)
	{ Id = "PeixeEstelar", Name = "Peixe-Estelar", Zone = "Fenda", Rarity = "Raro", Value = 19000, Weight = 55, Shape = "fish", Color = c(255, 240, 185), Size = 1.4, Speed = 10, Glow = c(255, 240, 185) },
	{ Id = "MedusaNebulosa", Name = "Medusa-Nebulosa", Zone = "Fenda", Rarity = "Épico", Value = 46000, Weight = 22, Shape = "jelly", Color = c(150, 80, 255), Size = 1.9, Speed = 3, Glow = c(170, 110, 255) },
	{ Id = "CoracaoDoAbismo", Name = "Coração-do-Abismo", Zone = "Fenda", Rarity = "Mítico", Value = 250000, Weight = 1, Shape = "orb", Color = c(255, 40, 90), Size = 2, Speed = 4, Glow = c(255, 40, 90) },
}

local byId = {}
for index, def in Creatures.List do
	def.Index = index
	byId[def.Id] = def
end

function Creatures.Get(id: string)
	return byId[id]
end

function Creatures.CatchTime(def): number
	return Creatures.Rarities[def.Rarity].CatchTime
end

function Creatures.RarityColor(def): Color3
	return Creatures.Rarities[def.Rarity].Color
end

return Creatures
