-- Formato do fosso. Usado pelo servidor (gerar paredes e criaturas) e pelo cliente.

local GameConfig = require(script.Parent.Config.GameConfig)

local World = {}

-- Raio interno do fosso numa certa profundidade (ondula para não parecer um cano).
function World.RadiusAt(depth: number): number
	return 112 + 20 * math.sin(depth / 140) + 10 * math.sin(depth / 53 + 1.3)
end

function World.DepthOf(y: number): number
	return GameConfig.SurfaceY - y
end

function World.YAt(depth: number): number
	return GameConfig.SurfaceY - depth
end

return World
