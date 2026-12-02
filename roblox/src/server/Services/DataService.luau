-- Salva e carrega o progresso dos jogadores (DataStore).
-- No Studio, ative: Game Settings > Security > "Enable Studio Access to API Services"
-- para testar o salvamento. Sem isso o jogo funciona, mas não salva.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)
local Upgrades = require(Shared.Config.Upgrades)
local Remotes = require(Shared.Remotes)

local DataService = {}

local TEMPLATE = {
	Version = 1,
	Pearls = 0,
	TotalEarned = 0,
	TotalCaught = 0,
	Deepest = 0,
	Dives = 0,
	Upgrades = {
		Oxygen = 1,
		Hull = 1,
		Engine = 1,
		Cargo = 1,
		Lamp = 1,
	},
	-- Bestiary[creatureId] = { Count = n, Mutations = { Dourada = true, ... } }
	Bestiary = {},
}

local store: DataStore? = nil
local profiles: { [Player]: { Data: any, CanSave: boolean } } = {}

local function deepCopy(value)
	if type(value) ~= "table" then
		return value
	end
	local copy = {}
	for key, inner in value do
		copy[key] = deepCopy(inner)
	end
	return copy
end

local function reconcile(data, template)
	for key, value in template do
		if data[key] == nil then
			data[key] = deepCopy(value)
		elseif type(value) == "table" and type(data[key]) == "table" then
			reconcile(data[key], value)
		end
	end
end

local function keyFor(player: Player): string
	return "u_" .. player.UserId
end

local function pushToClient(player: Player)
	local profile = profiles[player]
	if not profile then
		return
	end
	local data = profile.Data
	player:SetAttribute("Pearls", data.Pearls)
	player:SetAttribute("Deepest", math.floor(data.Deepest))
	for _, id in Upgrades.Order do
		player:SetAttribute("Up_" .. id, data.Upgrades[id])
	end
	local leaderstats = player:FindFirstChild("leaderstats")
	if leaderstats then
		leaderstats[GameConfig.CurrencyName].Value = data.Pearls
		leaderstats.Recorde.Value = math.floor(data.Deepest)
	end
end

local function createLeaderstats(player: Player)
	local leaderstats = Instance.new("Folder")
	leaderstats.Name = "leaderstats"
	local pearls = Instance.new("IntValue")
	pearls.Name = GameConfig.CurrencyName
	pearls.Parent = leaderstats
	local record = Instance.new("IntValue")
	record.Name = "Recorde"
	record.Parent = leaderstats
	leaderstats.Parent = player
end

local function load(player: Player)
	local data = nil
	local loadedOk = false

	if store then
		local attempts = if RunService:IsStudio() then 1 else 4
		for attempt = 1, attempts do
			local ok, result = pcall(function()
				return (store :: DataStore):GetAsync(keyFor(player))
			end)
			if ok then
				data = result
				loadedOk = true
				break
			end
			warn(("[DataService] Falha ao carregar %s (tentativa %d): %s"):format(player.Name, attempt, tostring(result)))
			if attempt < attempts then
				task.wait(attempt * 2)
			end
		end
	end

	if not loadedOk and store and not RunService:IsStudio() then
		player:Kick("Não conseguimos carregar seu progresso. Entre de novo em alguns segundos!")
		return
	end
	if player.Parent ~= Players then
		return
	end

	if type(data) ~= "table" then
		data = deepCopy(TEMPLATE)
	end
	reconcile(data, TEMPLATE)

	profiles[player] = { Data = data, CanSave = loadedOk }
	createLeaderstats(player)
	pushToClient(player)
	player:SetAttribute("DataLoaded", true)

	if not loadedOk then
		warn("[DataService] Rodando SEM salvar (normal no Studio sem acesso às APIs).")
	end
end

local function save(player: Player): boolean
	local profile = profiles[player]
	if not profile or not profile.CanSave or not store then
		return false
	end
	local ok, err = pcall(function()
		(store :: DataStore):UpdateAsync(keyFor(player), function()
			return profile.Data
		end)
	end)
	if not ok then
		warn(("[DataService] Falha ao salvar %s: %s"):format(player.Name, tostring(err)))
	end
	return ok
end

function DataService.Init()
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(GameConfig.DataStoreName)
	end)
	if ok then
		store = result
	else
		warn("[DataService] DataStore indisponível: " .. tostring(result))
	end

	Players.PlayerRemoving:Connect(function(player)
		save(player)
		profiles[player] = nil
	end)

	Remotes.GetBestiary.OnServerInvoke = function(player)
		local profile = profiles[player]
		return if profile then profile.Data.Bestiary else {}
	end

	task.spawn(function()
		while true do
			task.wait(GameConfig.AutosaveInterval)
			for player in profiles do
				task.spawn(save, player)
			end
		end
	end)

	game:BindToClose(function()
		local pending = 0
		for player in profiles do
			pending += 1
			task.spawn(function()
				save(player)
				pending -= 1
			end)
		end
		local started = os.clock()
		while pending > 0 and os.clock() - started < 25 do
			task.wait(0.1)
		end
	end)
end

function DataService.Load(player: Player)
	load(player)
end

function DataService.IsLoaded(player: Player): boolean
	return profiles[player] ~= nil
end

function DataService.Get(player: Player)
	local profile = profiles[player]
	return profile and profile.Data
end

function DataService.GetUpgrade(player: Player, id: string): number
	local data = DataService.Get(player)
	return if data then data.Upgrades[id] or 1 else 1
end

function DataService.GetUpgradeValue(player: Player, id: string): number
	return Upgrades.GetValue(id, DataService.GetUpgrade(player, id))
end

function DataService.SetUpgrade(player: Player, id: string, level: number)
	local data = DataService.Get(player)
	if data then
		data.Upgrades[id] = level
		pushToClient(player)
	end
end

function DataService.AddPearls(player: Player, amount: number)
	local data = DataService.Get(player)
	if not data or amount <= 0 then
		return
	end
	amount = math.floor(amount)
	data.Pearls += amount
	data.TotalEarned += amount
	pushToClient(player)
end

function DataService.SpendPearls(player: Player, amount: number): boolean
	local data = DataService.Get(player)
	if not data or data.Pearls < amount then
		return false
	end
	data.Pearls -= amount
	pushToClient(player)
	return true
end

-- Registra a captura no bestiário. Retorna (espécie nova?, mutação nova?)
function DataService.RegisterCatch(player: Player, creatureId: string, mutationId: string?): (boolean, boolean)
	local data = DataService.Get(player)
	if not data then
		return false, false
	end
	local entry = data.Bestiary[creatureId]
	local isNew = entry == nil
	if not entry then
		entry = { Count = 0, Mutations = {} }
		data.Bestiary[creatureId] = entry
	end
	entry.Count += 1
	data.TotalCaught += 1
	local isNewMutation = false
	if mutationId and not entry.Mutations[mutationId] then
		entry.Mutations[mutationId] = true
		isNewMutation = true
	end
	Remotes.BestiarySync:FireClient(player, data.Bestiary)
	return isNew, isNewMutation
end

function DataService.UpdateDeepest(player: Player, depth: number)
	local data = DataService.Get(player)
	if data and depth > data.Deepest + 1 then
		data.Deepest = math.floor(depth)
		pushToClient(player)
	end
end

function DataService.AddDive(player: Player)
	local data = DataService.Get(player)
	if data then
		data.Dives += 1
	end
end

return DataService
