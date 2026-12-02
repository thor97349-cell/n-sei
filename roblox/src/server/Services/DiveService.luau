-- Controla o mergulho: cria o submarino, gasta oxigênio, aplica pressão,
-- guarda a carga e vende tudo quando o jogador volta à superfície.
-- O servidor é a autoridade: o cliente só pilota.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)
local Remotes = require(Shared.Remotes)
local World = require(Shared.World)

local DataService = require(script.Parent.DataService)
local SubmarineBuilder = require(script.Parent.SubmarineBuilder)

local DiveService = {}

type CargoItem = { Id: string, Mutation: string?, Value: number }
type DiveState = {
	Sub: Model,
	Hull: BasePart,
	Seat: Seat,
	Humanoid: Humanoid,
	Cargo: { CargoItem },
	CargoMax: number,
	Oxygen: number,
	MaxOxygen: number,
	HullHealth: number,
	MaxDepth: number,
	Speed: number,
	Armed: boolean,
	Deepest: number,
	LastPos: Vector3,
	LastValidTime: number,
	Ending: boolean,
	Connections: { RBXScriptConnection },
}

local states: { [Player]: DiveState } = {}
local lastDiveRequest: { [Player]: number } = {}
local subsFolder: Folder

local function setDiveAttributes(player: Player, state: DiveState?)
	if state then
		player:SetAttribute("Diving", true)
		player:SetAttribute("Oxygen", state.Oxygen)
		player:SetAttribute("MaxOxygen", state.MaxOxygen)
		player:SetAttribute("Hull", state.HullHealth)
		player:SetAttribute("MaxDepth", state.MaxDepth)
		player:SetAttribute("Speed", state.Speed)
		player:SetAttribute("CargoCount", #state.Cargo)
		player:SetAttribute("CargoMax", state.CargoMax)
	else
		player:SetAttribute("Diving", false)
		player:SetAttribute("CargoCount", 0)
		player:SetAttribute("Hull", 1)
	end
end

function DiveService.Notify(player: Player, text: string, kind: string?)
	Remotes.Notify:FireClient(player, text, kind or "info")
end

function DiveService.IsDiving(player: Player): boolean
	local state = states[player]
	return state ~= nil and not state.Ending
end

function DiveService.GetSubPosition(player: Player): Vector3?
	local state = states[player]
	return if state then state.Hull.Position else nil
end

function DiveService.IsCargoFull(player: Player): boolean
	local state = states[player]
	return state == nil or #state.Cargo >= state.CargoMax
end

function DiveService.AddCargo(player: Player, item: CargoItem): boolean
	local state = states[player]
	if not state or state.Ending or #state.Cargo >= state.CargoMax then
		return false
	end
	table.insert(state.Cargo, item)
	player:SetAttribute("CargoCount", #state.Cargo)
	return true
end

local function endDive(player: Player, state: DiveState)
	state.Ending = true
	states[player] = nil
	for _, connection in state.Connections do
		connection:Disconnect()
	end
	setDiveAttributes(player, nil)

	local humanoid = state.Humanoid
	state.Sub:Destroy()

	if humanoid.Parent and humanoid.Health > 0 then
		humanoid.Sit = false
		local character = humanoid.Parent :: Model
		character:PivotTo(GameConfig.ReturnCFrame)
	end
end

local function surface(player: Player, state: DiveState)
	local total = 0
	for _, item in state.Cargo do
		total += item.Value
	end
	DataService.AddPearls(player, total)
	DataService.UpdateDeepest(player, state.Deepest)
	DataService.AddDive(player)
	Remotes.DiveResult:FireClient(player, {
		Success = true,
		Items = state.Cargo,
		Total = total,
		Deepest = math.floor(state.Deepest),
	})
	endDive(player, state)
end

function DiveService.Fail(player: Player, reason: string)
	local state = states[player]
	if not state or state.Ending then
		return
	end
	DataService.UpdateDeepest(player, state.Deepest)
	Remotes.DiveResult:FireClient(player, {
		Success = false,
		Reason = reason,
		Lost = #state.Cargo,
		Deepest = math.floor(state.Deepest),
	})
	endDive(player, state)
end

function DiveService.StartDive(player: Player)
	if states[player] or not DataService.IsLoaded(player) then
		return
	end
	local now = os.clock()
	if (lastDiveRequest[player] or 0) + GameConfig.DiveCooldown > now then
		return
	end
	lastDiveRequest[player] = now

	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not character or not humanoid or not root or humanoid.Health <= 0 then
		return
	end
	if root.Position.Y < GameConfig.SurfaceY - GameConfig.TerrainWaterDepth then
		return
	end

	local sub = SubmarineBuilder.Build(DataService.GetUpgradeValue(player, "Lamp"))
	sub.Name = tostring(player.UserId)
	sub:SetAttribute("OwnerUserId", player.UserId)
	sub:PivotTo(GameConfig.SubSpawnCFrame)
	sub.Parent = subsFolder

	local hull = sub.PrimaryPart :: BasePart
	local seat = sub:FindFirstChild("Seat") :: Seat

	character:PivotTo(seat.CFrame * CFrame.new(0, 2.5, 0))
	seat:Sit(humanoid)
	hull:SetNetworkOwner(player)

	local maxOxygen = DataService.GetUpgradeValue(player, "Oxygen")
	local state: DiveState = {
		Sub = sub,
		Hull = hull,
		Seat = seat,
		Humanoid = humanoid,
		Cargo = {},
		CargoMax = DataService.GetUpgradeValue(player, "Cargo"),
		Oxygen = maxOxygen,
		MaxOxygen = maxOxygen,
		HullHealth = 1,
		MaxDepth = DataService.GetUpgradeValue(player, "Hull"),
		Speed = DataService.GetUpgradeValue(player, "Engine"),
		Armed = false,
		Deepest = 0,
		LastPos = hull.Position,
		LastValidTime = os.clock(),
		Ending = false,
		Connections = {},
	}
	states[player] = state
	setDiveAttributes(player, state)

	table.insert(state.Connections, humanoid.Died:Connect(function()
		DiveService.Fail(player, "died")
	end))
	-- Se o jogador sair do assento (pular), senta de novo.
	table.insert(state.Connections, seat:GetPropertyChangedSignal("Occupant"):Connect(function()
		if state.Ending or seat.Occupant ~= nil then
			return
		end
		task.delay(0.1, function()
			if states[player] == state and seat.Occupant == nil and humanoid.Health > 0 and humanoid.Parent then
				(humanoid.Parent :: Model):PivotTo(seat.CFrame * CFrame.new(0, 2.5, 0))
				seat:Sit(humanoid)
			end
		end)
	end))
end

local function updateDive(player: Player, state: DiveState, dt: number)
	local hull = state.Hull
	if not hull.Parent then
		DiveService.Fail(player, "lost")
		return
	end

	-- Anti-teleporte: a cada ~1 s confere se o submarino não andou mais do que o motor permite.
	-- (Janela de 1 s para não punir quem tem lag.)
	local now = os.clock()
	local position = hull.Position
	local elapsed = now - state.LastValidTime
	if elapsed >= 1 then
		local allowed = state.Speed * 1.6 * elapsed + 25
		if (position - state.LastPos).Magnitude > allowed then
			state.Sub:PivotTo(CFrame.new(state.LastPos) * hull.CFrame.Rotation)
			hull.AssemblyLinearVelocity = Vector3.zero
			position = state.LastPos
		end
		state.LastPos = position
		state.LastValidTime = now
	end

	local depth = World.DepthOf(position.Y)
	if depth > state.Deepest then
		state.Deepest = depth
	end

	-- Voltou para a superfície: vende tudo
	if depth > GameConfig.ArmDepth then
		state.Armed = true
	end
	if state.Armed and depth <= GameConfig.SurfaceEndDepth then
		surface(player, state)
		return
	end

	-- Oxigênio
	if depth > 1 then
		state.Oxygen -= dt
		if state.Oxygen <= 0 then
			DiveService.Fail(player, "oxygen")
			return
		end
	else
		state.Oxygen = math.min(state.MaxOxygen, state.Oxygen + dt * 10)
	end

	-- Pressão
	if depth > state.MaxDepth then
		state.HullHealth -= dt / GameConfig.PressureImplodeSeconds
		if state.HullHealth <= 0 then
			DiveService.Fail(player, "pressure")
			return
		end
	else
		state.HullHealth = math.min(1, state.HullHealth + dt * GameConfig.HullRepairPerSecond)
	end

	player:SetAttribute("Oxygen", math.floor(state.Oxygen * 10) / 10)
	player:SetAttribute("Hull", math.floor(state.HullHealth * 100) / 100)
end

-- Dá para nadar na água de cima, mas quem afundar demais sem submarino volta para a ilha.
local function rescueSwimmers()
	for _, player in Players:GetPlayers() do
		if not states[player] then
			local character = player.Character
			local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
			if character and root and root.Position.Y < GameConfig.SurfaceY - GameConfig.TerrainWaterDepth - 6 then
				character:PivotTo(GameConfig.SpawnCFrame)
				root.AssemblyLinearVelocity = Vector3.zero
			end
		end
	end
end

function DiveService.Init()
	subsFolder = Instance.new("Folder")
	subsFolder.Name = "Subs"
	subsFolder.Parent = workspace

	Remotes.RequestDive.OnServerEvent:Connect(function(player)
		DiveService.StartDive(player)
	end)

	local map = workspace:WaitForChild("Map")
	local divePad = map:FindFirstChild("DivePlatform", true)
	local prompt = divePad and divePad:FindFirstChild("DivePrompt")
	if prompt then
		(prompt :: ProximityPrompt).Triggered:Connect(function(player)
			DiveService.StartDive(player)
		end)
	end

	local accumulator = 0
	RunService.Heartbeat:Connect(function(dt)
		accumulator += dt
		if accumulator < 0.1 then
			return
		end
		local step = accumulator
		accumulator = 0
		for player, state in states do
			if not state.Ending then
				updateDive(player, state, step)
			end
		end
		rescueSwimmers()
	end)

	Players.PlayerRemoving:Connect(function(player)
		local state = states[player]
		if state then
			endDive(player, state)
		end
		lastDiveRequest[player] = nil
	end)
end

return DiveService
