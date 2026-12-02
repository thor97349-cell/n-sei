-- Ponto de entrada do cliente do ABISMO.

local Players = game:GetService("Players")

local player = Players.LocalPlayer
if not player:GetAttribute("DataLoaded") then
	player:GetAttributeChangedSignal("DataLoaded"):Wait()
end

local Controllers = script.Parent.Controllers
local Kit = require(script.Parent.UI.Kit)

local _, root = Kit.createRoot("AbismoUI")

require(Controllers.AtmosphereController).Init()
require(Controllers.SubmarineController).Init()
require(Controllers.HUDController).Init(root)
require(Controllers.ShopController).Init(root)
require(Controllers.BestiaryController).Init(root)
