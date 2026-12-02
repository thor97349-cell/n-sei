-- Abertura cinematográfica: a câmera passa pela ilha, mergulha o olhar no abismo
-- e volta para o jogador, com o título do jogo. Clique/toque para pular.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local GameConfig = require(Shared.Config.GameConfig)

local Kit = require(script.Parent.Parent.UI.Kit)

local player = Players.LocalPlayer

local IntroController = {}

local function buildTitle(): (ScreenGui, TextLabel, TextLabel, TextLabel)
	local gui = Kit.new("ScreenGui", {
		Name = "Intro",
		IgnoreGuiInset = true,
		ResetOnSpawn = false,
		DisplayOrder = 10,
		Parent = player:WaitForChild("PlayerGui"),
	})
	-- faixas de cinema
	for _, top in { true, false } do
		Kit.new("Frame", {
			AnchorPoint = Vector2.new(0, if top then 0 else 1),
			Position = UDim2.fromScale(0, if top then 0 else 1),
			Size = UDim2.new(1, 0, 0.09, 0),
			BackgroundColor3 = Color3.new(0, 0, 0),
			BorderSizePixel = 0,
			Parent = gui,
		})
	end
	local title = Kit.label({
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.4),
		Size = UDim2.fromScale(0.9, 0.22),
		Text = "ABISMO",
		Font = Kit.TitleFont,
		TextScaled = true,
		TextTransparency = 1,
		Outline = false,
		Parent = gui,
	})
	Kit.new("UIGradient", {
		Color = ColorSequence.new({
			ColorSequenceKeypoint.new(0, Color3.fromRGB(150, 245, 255)),
			ColorSequenceKeypoint.new(0.55, Color3.fromRGB(40, 150, 255)),
			ColorSequenceKeypoint.new(1, Color3.fromRGB(30, 40, 120)),
		}),
		Rotation = 90,
		Parent = title,
	})
	Kit.new("UIStroke", { Color = Color3.fromRGB(5, 10, 30), Thickness = 4, Transparency = 1, Parent = title })
	local subtitle = Kit.label({
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.fromScale(0.5, 0.52),
		Size = UDim2.fromScale(0.8, 0.06),
		Text = "Até onde você tem coragem de descer?",
		Font = Kit.TitleFont,
		TextScaled = true,
		TextTransparency = 1,
		Outline = "thick",
		Parent = gui,
	})
	local skip = Kit.label({
		AnchorPoint = Vector2.new(0.5, 1),
		Position = UDim2.new(0.5, 0, 0.9, -8),
		Size = UDim2.fromOffset(400, 22),
		Text = "clique ou toque para pular",
		TextSize = 16,
		TextColor3 = Color3.fromRGB(190, 210, 230),
		TextTransparency = 1,
		Parent = gui,
	})
	return gui, title, subtitle, skip
end

-- Toca a abertura e só retorna quando ela acaba (ou é pulada).
function IntroController.Play()
	if not GameConfig.ShowIntro then
		return
	end
	local character = player.Character or player.CharacterAdded:Wait()
	local rootPart = character:WaitForChild("HumanoidRootPart", 10) :: BasePart?
	local camera = Workspace.CurrentCamera
	if not rootPart or not camera then
		return
	end

	local gui, title, subtitle, skip = buildTitle()
	local finished = false
	local activeTween: Tween? = nil

	local function finish()
		if finished then
			return
		end
		finished = true
		if activeTween then
			activeTween:Cancel()
		end
	end

	local inputConnection = UserInputService.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1
			or input.UserInputType == Enum.UserInputType.Touch
			or input.KeyCode == Enum.KeyCode.Space
			or input.KeyCode == Enum.KeyCode.Return
			or input.KeyCode == Enum.KeyCode.ButtonA
		then
			finish()
		end
	end)

	local island = GameConfig.IslandCenter
	local shots = {
		{ CFrame.lookAt(Vector3.new(170, 75, island.Z + 110), Vector3.new(0, 0, 110)), 0 },
		{ CFrame.lookAt(Vector3.new(-40, 55, 150), Vector3.new(0, -10, 40)), 3.2 },
		{ CFrame.lookAt(Vector3.new(0, 40, 70), Vector3.new(0, -90, -5)), 2.6 },
	}

	camera.CameraType = Enum.CameraType.Scriptable
	camera.CFrame = shots[1][1]

	local fadeIn = TweenInfo.new(1.2, Enum.EasingStyle.Quad)
	TweenService:Create(title, fadeIn, { TextTransparency = 0 }):Play()
	TweenService:Create(title:FindFirstChildOfClass("UIStroke") :: UIStroke, fadeIn, { Transparency = 0 }):Play()
	task.delay(0.7, function()
		TweenService:Create(subtitle, fadeIn, { TextTransparency = 0 }):Play()
		TweenService:Create(skip, fadeIn, { TextTransparency = 0.3 }):Play()
	end)

	for i = 2, #shots do
		if finished then
			break
		end
		local tween = TweenService:Create(camera, TweenInfo.new(shots[i][2], Enum.EasingStyle.Sine, Enum.EasingDirection.InOut), { CFrame = shots[i][1] })
		activeTween = tween
		tween:Play()
		tween.Completed:Wait()
	end
	if not finished then
		task.wait(0.4)
	end

	-- some com o título e volta para trás do jogador
	local fadeOut = TweenInfo.new(0.5)
	for _, label in { title, subtitle, skip } do
		TweenService:Create(label, fadeOut, { TextTransparency = 1 }):Play()
	end
	local stroke = title:FindFirstChildOfClass("UIStroke")
	if stroke then
		TweenService:Create(stroke, fadeOut, { Transparency = 1 }):Play()
	end
	if not finished then
		local behind = CFrame.lookAt((rootPart.CFrame * CFrame.new(0, 6, 16)).Position, rootPart.Position + Vector3.new(0, 2, 0))
		local tween = TweenService:Create(camera, TweenInfo.new(1.4, Enum.EasingStyle.Quad, Enum.EasingDirection.InOut), { CFrame = behind })
		activeTween = tween
		tween:Play()
		tween.Completed:Wait()
	end
	finished = true
	inputConnection:Disconnect()
	camera.CameraType = Enum.CameraType.Custom
	task.delay(0.6, function()
		gui:Destroy()
	end)
end

return IntroController
