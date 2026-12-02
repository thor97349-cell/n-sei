-- Configurações gerais do ABISMO.
-- Mexa aqui para balancear o jogo sem precisar tocar no resto do código.

local GameConfig = {}

-- Mundo
GameConfig.SurfaceY = 0 -- altura da superfície do mar (em studs)
GameConfig.WorldDepth = 2600 -- profundidade total do fosso (1 stud = 1 metro no HUD)

-- Moeda
GameConfig.CurrencyName = "Pérolas"
GameConfig.CurrencyIcon = "🦪"

-- Ilha e doca
GameConfig.IslandCenter = Vector3.new(0, 0, 215)
GameConfig.SpawnCFrame = CFrame.new(0, 6, 235)
GameConfig.DivePlatformCenter = Vector3.new(0, 4.5, 62)
GameConfig.ReturnCFrame = CFrame.lookAt(Vector3.new(0, 9, 70), Vector3.new(0, 9, 0))
GameConfig.SubSpawnCFrame = CFrame.lookAt(Vector3.new(0, -14, 55), Vector3.new(0, -14, 0))

-- Mergulho
GameConfig.ArmDepth = 18 -- precisa passar dessa profundidade antes de "emergir" contar
GameConfig.SurfaceEndDepth = 4 -- voltar acima dessa profundidade encerra o mergulho e vende tudo
GameConfig.PressureImplodeSeconds = 4 -- segundos além do limite do casco até implodir
GameConfig.HullRepairPerSecond = 0.6
GameConfig.CatchDistance = 24 -- distância máxima (studs) entre o submarino e a criatura
GameConfig.FirstCatchBonus = 1 -- bônus da primeira captura de uma espécie (x valor da criatura)
GameConfig.DiveCooldown = 1.5

-- Criaturas
GameConfig.CreaturesPerZone = 10
GameConfig.RespawnDelay = { 5, 11 }

-- Evento global
GameConfig.Event = {
	Id = "MareVermelha",
	Name = "MARÉ VERMELHA",
	Interval = 45 * 60, -- de quanto em quanto tempo acontece (segundos)
	Duration = 10 * 60, -- quanto tempo dura
	FirstDelay = 8 * 60, -- primeiro evento depois que o servidor abre
	StudioFirstDelay = 60, -- no Studio começa rápido, para testar
	LuckMultiplier = 3, -- chance de mutação multiplicada
	ValueMultiplier = 1.5, -- valor das capturas multiplicado
}

-- Dados
GameConfig.DataStoreName = "AbismoData_v1"
GameConfig.AutosaveInterval = 120

return GameConfig
