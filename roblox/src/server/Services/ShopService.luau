-- Compra de melhorias do submarino.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Upgrades = require(Shared.Config.Upgrades)
local Remotes = require(Shared.Remotes)

local DataService = require(script.Parent.DataService)
local DiveService = require(script.Parent.DiveService)

local ShopService = {}

local lastPurchase: { [Player]: number } = {}

local function buy(player: Player, upgradeId: unknown): (boolean, any)
	if typeof(upgradeId) ~= "string" or not Upgrades.Defs[upgradeId] then
		return false, "Melhoria inválida."
	end
	if not DataService.IsLoaded(player) then
		return false, "Carregando seus dados..."
	end
	if DiveService.IsDiving(player) then
		return false, "Volte para a superfície para comprar."
	end
	local now = os.clock()
	if (lastPurchase[player] or 0) + 0.25 > now then
		return false, "Calma!"
	end
	lastPurchase[player] = now

	local level = DataService.GetUpgrade(player, upgradeId)
	local cost = Upgrades.GetNextCost(upgradeId, level)
	if not cost then
		return false, "Nível máximo!"
	end
	if not DataService.SpendPearls(player, cost) then
		return false, "Pérolas insuficientes."
	end
	DataService.SetUpgrade(player, upgradeId, level + 1)
	return true, level + 1
end

function ShopService.Init()
	Remotes.BuyUpgrade.OnServerInvoke = buy
	Players.PlayerRemoving:Connect(function(player)
		lastPurchase[player] = nil
	end)
end

return ShopService
