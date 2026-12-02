-- Zonas de profundidade. Cada zona tem suas criaturas, cor de parede e atmosfera.
-- Os valores de atmosfera (Fog, Ambient, etc.) valem para o INÍCIO da zona;
-- o cliente interpola suavemente entre uma zona e a próxima.

local Zones = {
	{
		Id = "Recife",
		Name = "Recife Raso",
		Min = 0,
		Max = 150,
		Accent = Color3.fromRGB(80, 220, 230),
		Wall = Color3.fromRGB(190, 165, 120),
		WallMaterial = Enum.Material.Rock,
		Fog = Color3.fromRGB(45, 150, 190),
		FogEnd = 280,
		Ambient = Color3.fromRGB(140, 185, 200),
		Brightness = 2,
		Tint = Color3.fromRGB(210, 240, 255),
	},
	{
		Id = "Kelp",
		Name = "Floresta de Kelp",
		Min = 150,
		Max = 400,
		Accent = Color3.fromRGB(110, 220, 110),
		Wall = Color3.fromRGB(85, 95, 70),
		WallMaterial = Enum.Material.Slate,
		Fog = Color3.fromRGB(25, 105, 105),
		FogEnd = 230,
		Ambient = Color3.fromRGB(90, 130, 115),
		Brightness = 1.2,
		Tint = Color3.fromRGB(200, 255, 225),
	},
	{
		Id = "Crepusculo",
		Name = "Zona do Crepúsculo",
		Min = 400,
		Max = 800,
		Accent = Color3.fromRGB(90, 140, 255),
		Wall = Color3.fromRGB(55, 65, 90),
		WallMaterial = Enum.Material.Slate,
		Fog = Color3.fromRGB(14, 45, 90),
		FogEnd = 180,
		Ambient = Color3.fromRGB(50, 70, 105),
		Brightness = 0.5,
		Tint = Color3.fromRGB(190, 210, 255),
	},
	{
		Id = "MeiaNoite",
		Name = "Zona da Meia-Noite",
		Min = 800,
		Max = 1300,
		Accent = Color3.fromRGB(170, 90, 255),
		Wall = Color3.fromRGB(30, 30, 42),
		WallMaterial = Enum.Material.Basalt,
		Fog = Color3.fromRGB(5, 12, 30),
		FogEnd = 130,
		Ambient = Color3.fromRGB(22, 26, 45),
		Brightness = 0.1,
		Tint = Color3.fromRGB(185, 190, 255),
	},
	{
		Id = "Abismo",
		Name = "O Abismo",
		Min = 1300,
		Max = 2000,
		Accent = Color3.fromRGB(255, 80, 120),
		Wall = Color3.fromRGB(28, 18, 30),
		WallMaterial = Enum.Material.Basalt,
		Fog = Color3.fromRGB(6, 2, 14),
		FogEnd = 100,
		Ambient = Color3.fromRGB(14, 8, 22),
		Brightness = 0,
		Tint = Color3.fromRGB(220, 180, 255),
	},
	{
		Id = "Fenda",
		Name = "A Fenda Cristalina",
		Min = 2000,
		Max = 2600,
		Accent = Color3.fromRGB(120, 255, 255),
		Wall = Color3.fromRGB(20, 22, 40),
		WallMaterial = Enum.Material.Glacier,
		Fog = Color3.fromRGB(12, 6, 32),
		FogEnd = 140,
		Ambient = Color3.fromRGB(40, 25, 70),
		Brightness = 0,
		Tint = Color3.fromRGB(200, 230, 255),
	},
}

local byId = {}
for index, zone in Zones do
	zone.Index = index
	byId[zone.Id] = zone
end

local module = {}
module.List = Zones

function module.Get(id: string)
	return byId[id]
end

function module.AtDepth(depth: number)
	for _, zone in Zones do
		if depth < zone.Max then
			return zone
		end
	end
	return Zones[#Zones]
end

return module
