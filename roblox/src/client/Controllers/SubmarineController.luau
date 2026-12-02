-- Pilotagem do submarino (o cliente é dono da física, o servidor confere tudo).
-- PC: WASD move, Espaço sobe, Q/Ctrl desce. Também dá para mergulhar mirando a câmera para baixo.
-- Celular: analógico move, botões ▲ ▼ na tela. Controle: analógico, A sobe, B desce.

local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)

local player = Players.LocalPlayer

local SubmarineController = {}

local ACCELERATION = 3.2
local TURN_SPEED = 4

local controls = nil
local active = false
local renderConnection: RBXScriptConnection? = nil
local hull: BasePart? = nil
local drive: LinearVelocity? = nil
local steer: AlignOrientation? = nil
local upHeld, downHeld = false, false
local velocity = Vector3.zero
local yaw = 0
local savedZoom = { Min = 0.5, Max = 128 }

local function getControls()
	if controls then
		return controls
	end
	local ok, result = pcall(function()
		local playerModule = require(player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule") :: ModuleScript)
		return playerModule:GetControls()
	end)
	if ok then
		controls = result
	end
	return controls
end

local function setJumpEnabled(enabled: boolean)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid:SetStateEnabled(Enum.HumanoidStateType.Jumping, enabled)
	end
end

local function onAscend(_, inputState: Enum.UserInputState)
	upHeld = inputState == Enum.UserInputState.Begin
	return Enum.ContextActionResult.Sink
end

local function onDescend(_, inputState: Enum.UserInputState)
	downHeld = inputState == Enum.UserInputState.Begin
	return Enum.ContextActionResult.Sink
end

local function angleDelta(from: number, to: number): number
	return (to - from + math.pi) % (2 * math.pi) - math.pi
end

local function update(dt: number)
	if not hull or not hull.Parent or not drive or not steer then
		return
	end
	local camera = Workspace.CurrentCamera
	local moveVector = Vector3.zero
	local ctrl = getControls()
	if ctrl then
		moveVector = ctrl:GetMoveVector()
	end

	local look = camera.CFrame.LookVector
	local flatLook = Vector3.new(look.X, 0, look.Z)
	if flatLook.Magnitude < 0.001 then
		flatLook = Vector3.new(0, 0, -1)
	end
	flatLook = flatLook.Unit
	local right = Vector3.new(-flatLook.Z, 0, flatLook.X)

	local horizontal = right * moveVector.X + flatLook * -moveVector.Z
	if horizontal.Magnitude > 1 then
		horizontal = horizontal.Unit
	end

	-- Andar para frente segue a inclinação da câmera (mira para baixo = desce).
	local forwardAmount = math.max(0, -moveVector.Z)
	local vertical = (if upHeld then 1 else 0) - (if downHeld then 1 else 0)
	vertical = math.clamp(vertical + look.Y * forwardAmount * 1.2, -1, 1)

	local speed = player:GetAttribute("Speed") or 22
	local desired = (horizontal + Vector3.new(0, vertical, 0))
	if desired.Magnitude > 1 then
		desired = desired.Unit
	end
	desired *= speed

	velocity = velocity:Lerp(desired, math.clamp(dt * ACCELERATION, 0, 1))

	-- Não deixa sair voando da água.
	if hull.Position.Y > GameConfig.SurfaceY - 1 and velocity.Y > 0 then
		velocity = Vector3.new(velocity.X, 0, velocity.Z)
	end
	drive.VectorVelocity = velocity

	-- Vira para onde está indo, inclina o nariz ao subir/descer e "deita" nas curvas.
	local flatVelocity = Vector3.new(velocity.X, 0, velocity.Z)
	local turn = 0
	if flatVelocity.Magnitude > 2 then
		local targetYaw = math.atan2(-flatVelocity.X, -flatVelocity.Z)
		turn = angleDelta(yaw, targetYaw)
		yaw += turn * math.clamp(dt * TURN_SPEED, 0, 1)
	end
	local pitch = math.clamp(velocity.Y / speed, -1, 1) * 0.45
	local roll = math.clamp(turn * 0.6, -0.4, 0.4)
	steer.CFrame = CFrame.fromEulerAnglesYXZ(pitch, yaw, roll)
end

function SubmarineController.Start()
	if active then
		return
	end
	local subs = Workspace:WaitForChild("Subs")
	local sub = subs:WaitForChild(tostring(player.UserId), 10)
	if not sub or player:GetAttribute("Diving") ~= true then
		return
	end
	hull = sub:WaitForChild("Hull", 5) :: BasePart
	if not hull then
		return
	end
	drive = hull:WaitForChild("Drive", 5) :: LinearVelocity
	steer = hull:WaitForChild("Steer", 5) :: AlignOrientation
	active = true

	local look = hull.CFrame.LookVector
	yaw = math.atan2(-look.X, -look.Z)
	velocity = Vector3.zero
	upHeld, downHeld = false, false

	setJumpEnabled(false)
	savedZoom.Min = player.CameraMinZoomDistance
	savedZoom.Max = player.CameraMaxZoomDistance
	player.CameraMaxZoomDistance = 45
	player.CameraMinZoomDistance = 14

	local priority = Enum.ContextActionPriority.High.Value
	ContextActionService:BindActionAtPriority("SubAscend", onAscend, true, priority, Enum.KeyCode.Space, Enum.KeyCode.ButtonA)
	ContextActionService:BindActionAtPriority("SubDescend", onDescend, true, priority, Enum.KeyCode.Q, Enum.KeyCode.LeftControl, Enum.KeyCode.ButtonB)
	ContextActionService:SetTitle("SubAscend", "▲")
	ContextActionService:SetTitle("SubDescend", "▼")
	ContextActionService:SetPosition("SubAscend", UDim2.new(1, -150, 1, -190))
	ContextActionService:SetPosition("SubDescend", UDim2.new(1, -150, 1, -110))

	renderConnection = RunService.RenderStepped:Connect(update)
end

function SubmarineController.Stop()
	if not active then
		return
	end
	active = false
	if renderConnection then
		renderConnection:Disconnect()
		renderConnection = nil
	end
	ContextActionService:UnbindAction("SubAscend")
	ContextActionService:UnbindAction("SubDescend")
	setJumpEnabled(true)
	player.CameraMinZoomDistance = savedZoom.Min
	player.CameraMaxZoomDistance = savedZoom.Max
	hull, drive, steer = nil, nil, nil
end

function SubmarineController.Init()
	getControls()
	local function onDivingChanged()
		if player:GetAttribute("Diving") then
			task.spawn(SubmarineController.Start)
		else
			SubmarineController.Stop()
		end
	end
	player:GetAttributeChangedSignal("Diving"):Connect(onDivingChanged)
	onDivingChanged()
end

return SubmarineController
