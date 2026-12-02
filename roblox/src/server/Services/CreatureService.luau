-- Faz as criaturas nascerem em cada zona, nadarem e serem capturadas.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)
local Creatures = require(Shared.Config.Creatures)
local Mutations = require(Shared.Config.Mutations)
local Zones = require(Shared.Config.Zones)
local World = require(Shared.World)
local CreatureVisuals = require(Shared.CreatureVisuals)
local Remotes = require(Shared.Remotes)

local DataService = require(script.Parent.DataService)
local DiveService = require(script.Parent.DiveService)

local CreatureService = {}

type ActiveCreature = {
	Model: Model,
	Root: BasePart,
	Def: any,
	Zone: any,
	Mutation: string?,
	Prompt: ProximityPrompt,
	Caught: boolean,
	Tween: Tween?,
}

local rng = Random.new()
local active: { [Model]: ActiveCreature } = {}
local zoneCounts: { [string]: number } = {}
local folder: Folder

local function eventId(): string?
	return workspace:GetAttribute("EventId")
end

local function currentLuck(): number
	return if eventId() then GameConfig.Event.LuckMultiplier else 1
end

local function pickCreature(zone)
	local activeEvent = eventId()
	local pool = {}
	local total = 0
	for _, def in Creatures.List do
		if def.Zone == zone.Id then
			local weight = def.Weight
			if def.EventOnly then
				weight = if activeEvent == def.EventOnly then def.EventWeight or 0 else 0
			end
			if weight > 0 then
				total += weight
				table.insert(pool, { def = def, weight = weight })
			end
		end
	end
	local roll = rng:NextNumber() * total
	for _, entry in pool do
		roll -= entry.weight
		if roll <= 0 then
			return entry.def
		end
	end
	return pool[#pool].def
end

local function clampToZone(position: Vector3, zone): Vector3
	local minDepth = math.max(zone.Min + 8, 20)
	local maxDepth = math.min(zone.Max - 8, GameConfig.WorldDepth - 10)
	local depth = math.clamp(World.DepthOf(position.Y), minDepth, maxDepth)
	local maxRadius = World.RadiusAt(depth) - 26
	local flat = Vector3.new(position.X, 0, position.Z)
	if flat.Magnitude > maxRadius then
		flat = flat.Unit * maxRadius
	end
	return Vector3.new(flat.X, World.YAt(depth), flat.Z)
end

local function randomPointInZone(zone): Vector3
	local minDepth = math.max(zone.Min + 8, 20)
	local maxDepth = math.min(zone.Max - 8, GameConfig.WorldDepth - 10)
	local depth = rng:NextNumber(minDepth, maxDepth)
	local radius = (World.RadiusAt(depth) - 26) * math.sqrt(rng:NextNumber())
	local angle = rng:NextNumber(0, math.pi * 2)
	return Vector3.new(math.cos(angle) * radius, World.YAt(depth), math.sin(angle) * radius)
end

local function promptText(info: ActiveCreature): string
	if info.Mutation then
		return ("%s [%s]"):format(info.Def.Name, Mutations.Defs[info.Mutation].Name)
	end
	return info.Def.Name
end

local function swim(info: ActiveCreature)
	while info.Model.Parent and not info.Caught do
		local current = info.Root.Position
		local offset = Vector3.new(rng:NextNumber(-45, 45), rng:NextNumber(-18, 18), rng:NextNumber(-45, 45))
		local target = clampToZone(current + offset, info.Zone)
		local distance = (target - current).Magnitude
		if distance > 2 then
			local duration = distance / info.Def.Speed
			local goal = CFrame.lookAt(target, target + (target - current).Unit)
			local tween = TweenService:Create(info.Root, TweenInfo.new(duration, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut), { CFrame = goal })
			info.Tween = tween
			tween:Play()
			tween.Completed:Wait()
		end
		if info.Caught or not info.Model.Parent then
			break
		end
		task.wait(rng:NextNumber(0.2, 1.8))
	end
end

local spawnCreature

local function despawn(info: ActiveCreature, respawn: boolean)
	if not active[info.Model] then
		return
	end
	active[info.Model] = nil
	zoneCounts[info.Zone.Id] -= 1
	if info.Tween then
		info.Tween:Cancel()
	end
	info.Model:Destroy()
	if respawn then
		local delayRange = GameConfig.RespawnDelay
		task.delay(rng:NextNumber(delayRange[1], delayRange[2]), function()
			if zoneCounts[info.Zone.Id] < GameConfig.CreaturesPerZone then
				spawnCreature(info.Zone)
			end
		end)
	end
end

local function playCatchAnimation(info: ActiveCreature, subPosition: Vector3)
	if info.Tween then
		info.Tween:Cancel()
	end
	local tween = TweenService:Create(info.Root, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.In), {
		CFrame = CFrame.new(subPosition) * info.Root.CFrame.Rotation,
	})
	tween:Play()
	tween.Completed:Wait()
end

local function tryCatch(player: Player, info: ActiveCreature)
	if info.Caught or not active[info.Model] then
		return
	end
	if not DiveService.IsDiving(player) then
		return
	end
	local subPosition = DiveService.GetSubPosition(player)
	if not subPosition or (subPosition - info.Root.Position).Magnitude > GameConfig.CatchDistance then
		return
	end
	if DiveService.IsCargoFull(player) then
		DiveService.Notify(player, "Porão cheio! Volte para a superfície para vender.", "warn")
		return
	end

	local eventMultiplier = if eventId() then GameConfig.Event.ValueMultiplier else 1
	local value = math.floor(info.Def.Value * Mutations.Multiplier(info.Mutation) * eventMultiplier)
	if not DiveService.AddCargo(player, { Id = info.Def.Id, Mutation = info.Mutation, Value = value }) then
		return
	end

	info.Caught = true
	info.Prompt.Enabled = false

	local isNew, isNewMutation = DataService.RegisterCatch(player, info.Def.Id, info.Mutation)
	local bonus = 0
	if isNew then
		bonus = math.floor(info.Def.Value * GameConfig.FirstCatchBonus)
		DataService.AddPearls(player, bonus)
	end

	Remotes.CatchResult:FireClient(player, {
		Id = info.Def.Id,
		Mutation = info.Mutation,
		Value = value,
		IsNew = isNew,
		IsNewMutation = isNewMutation,
		Bonus = bonus,
		Position = info.Root.Position,
	})

	task.spawn(function()
		playCatchAnimation(info, subPosition)
		despawn(info, true)
	end)
end

function spawnCreature(zone, forcedDef: any?)
	local def = forcedDef or pickCreature(zone)
	if not def then
		return
	end
	local model = CreatureVisuals.Build(def)
	local root = model.PrimaryPart :: BasePart
	local mutation = Mutations.Roll(rng, currentLuck())
	CreatureVisuals.ApplyMutation(model, mutation)

	local position = randomPointInZone(zone)
	model:PivotTo(CFrame.lookAt(position, position + Vector3.new(rng:NextNumber(-1, 1), 0, rng:NextNumber(-1, 1))))

	local prompt = Instance.new("ProximityPrompt")
	prompt.Name = "CatchPrompt"
	prompt.ActionText = "Capturar"
	prompt.KeyboardKeyCode = Enum.KeyCode.E
	prompt.GamepadKeyCode = Enum.KeyCode.ButtonX
	prompt.HoldDuration = Creatures.CatchTime(def)
	prompt.MaxActivationDistance = GameConfig.CatchDistance - 4
	prompt.RequiresLineOfSight = false
	prompt.Style = Enum.ProximityPromptStyle.Default
	prompt:SetAttribute("Rarity", def.Rarity)
	prompt.Parent = root

	local info: ActiveCreature = {
		Model = model,
		Root = root,
		Def = def,
		Zone = zone,
		Mutation = mutation,
		Prompt = prompt,
		Caught = false,
		Tween = nil,
	}
	prompt.ObjectText = promptText(info)
	model:SetAttribute("Rarity", def.Rarity)
	model.Parent = folder

	active[model] = info
	zoneCounts[zone.Id] += 1

	prompt.Triggered:Connect(function(player)
		tryCatch(player, info)
	end)
	task.spawn(swim, info)
end

-- Chamado pelo EventService quando um evento começa ou termina.
function CreatureService.OnEventChanged()
	local activeEvent = eventId()
	if activeEvent then
		-- Rerrola mutações das criaturas sem mutação, com a sorte do evento.
		for _, info in active do
			if not info.Mutation and not info.Caught then
				local mutation = Mutations.Roll(rng, currentLuck() - 1)
				if mutation then
					info.Mutation = mutation
					CreatureVisuals.ApplyMutation(info.Model, mutation)
					info.Prompt.ObjectText = promptText(info)
				end
			end
		end
		-- Criaturas exclusivas do evento já aparecem
		for _, def in Creatures.List do
			if def.EventOnly == activeEvent then
				local zone = Zones.Get(def.Zone)
				for _ = 1, 3 do
					spawnCreature(zone, def)
				end
			end
		end
	else
		-- Fim do evento: criaturas exclusivas vão embora
		local toRemove = {}
		for _, info in active do
			if info.Def.EventOnly and not info.Caught then
				table.insert(toRemove, info)
			end
		end
		for _, info in toRemove do
			despawn(info, true)
		end
	end
end

function CreatureService.Init()
	folder = Instance.new("Folder")
	folder.Name = "Creatures"
	folder.Parent = workspace

	for _, zone in Zones.List do
		zoneCounts[zone.Id] = 0
		for _ = 1, GameConfig.CreaturesPerZone do
			spawnCreature(zone)
		end
	end
end

return CreatureService
