-- Pequena biblioteca de interface: cores, fontes e componentes reutilizáveis.

local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local Workspace = game:GetService("Workspace")

local Kit = {}

Kit.Colors = {
	Panel = Color3.fromRGB(12, 22, 42),
	PanelLight = Color3.fromRGB(24, 40, 70),
	Text = Color3.fromRGB(255, 255, 255),
	Muted = Color3.fromRGB(165, 185, 215),
	Cyan = Color3.fromRGB(80, 220, 255),
	Green = Color3.fromRGB(55, 205, 105),
	Amber = Color3.fromRGB(255, 165, 35),
	Purple = Color3.fromRGB(150, 85, 255),
	Red = Color3.fromRGB(255, 65, 80),
	Gray = Color3.fromRGB(85, 95, 115),
	Gold = Color3.fromRGB(255, 210, 80),
}

Kit.TitleFont = Enum.Font.FredokaOne
Kit.BodyFont = Enum.Font.GothamBold

local DESIGN_SIZE = Vector2.new(1280, 800)

function Kit.new(className: string, props: { [string]: any }?, children: { Instance }?): any
	local instance = Instance.new(className)
	local parent = nil
	if props then
		for key, value in props do
			if key == "Parent" then
				parent = value
			else
				(instance :: any)[key] = value
			end
		end
	end
	if children then
		for _, child in children do
			child.Parent = instance
		end
	end
	if parent then
		instance.Parent = parent
	end
	return instance
end

function Kit.corner(radius: number?): UICorner
	return Kit.new("UICorner", { CornerRadius = UDim.new(0, radius or 12) })
end

function Kit.stroke(color: Color3, thickness: number?, transparency: number?): UIStroke
	return Kit.new("UIStroke", {
		Color = color,
		Thickness = thickness or 2,
		Transparency = transparency or 0,
		ApplyStrokeMode = Enum.ApplyStrokeMode.Border,
	})
end

function Kit.padding(pixels: number): UIPadding
	local p = UDim.new(0, pixels)
	return Kit.new("UIPadding", { PaddingTop = p, PaddingBottom = p, PaddingLeft = p, PaddingRight = p })
end

function Kit.hex(color: Color3): string
	return "#" .. color:ToHex()
end

-- Texto com contorno preto (legível em qualquer fundo).
function Kit.label(props: { [string]: any }): TextLabel
	local defaults = {
		BackgroundTransparency = 1,
		Font = Kit.BodyFont,
		TextColor3 = Kit.Colors.Text,
		TextSize = 20,
		RichText = true,
	}
	for key, value in props do
		if key ~= "Outline" then
			defaults[key] = value
		end
	end
	local label = Kit.new("TextLabel", defaults)
	if props.Outline ~= false then
		Kit.new("UIStroke", {
			Color = Color3.new(0, 0, 0),
			Thickness = if props.Outline == "thick" then 3 else 1.5,
			Transparency = 0.2,
			ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual,
			Parent = label,
		})
	end
	return label
end

local function scaleOf(guiObject: GuiObject): UIScale
	local scale = guiObject:FindFirstChild("PopScale")
	if not scale then
		scale = Kit.new("UIScale", { Name = "PopScale", Parent = guiObject })
	end
	return scale :: UIScale
end

-- Efeito de "pulo" rápido num elemento.
function Kit.pop(guiObject: GuiObject, amount: number?)
	local scale = scaleOf(guiObject)
	scale.Scale = 1 + (amount or 0.15)
	TweenService:Create(scale, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

function Kit.button(text: string, color: Color3, size: UDim2, onClick: (() -> ())?, textSize: number?): TextButton
	local button = Kit.new("TextButton", {
		Size = size,
		BackgroundColor3 = color,
		AutoButtonColor = false,
		Font = Kit.TitleFont,
		Text = text,
		TextSize = textSize or 24,
		TextColor3 = Kit.Colors.Text,
		TextStrokeColor3 = Color3.new(0, 0, 0),
		TextStrokeTransparency = 0.55,
	}, {
		Kit.corner(14),
		Kit.new("UIStroke", { Color = color:Lerp(Color3.new(0, 0, 0), 0.45), Thickness = 3, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }),
		Kit.new("UIGradient", {
			Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(200, 200, 200)),
			Rotation = 90,
		}),
	})
	local scale = scaleOf(button)
	local function tweenScale(value: number)
		TweenService:Create(scale, TweenInfo.new(0.12, Enum.EasingStyle.Quad), { Scale = value }):Play()
	end
	button.MouseEnter:Connect(function()
		tweenScale(1.05)
	end)
	button.MouseLeave:Connect(function()
		tweenScale(1)
	end)
	button.MouseButton1Down:Connect(function()
		tweenScale(0.94)
	end)
	button.MouseButton1Up:Connect(function()
		tweenScale(1.05)
	end)
	if onClick then
		button.Activated:Connect(function()
			local Sfx = require(script.Parent.Parent.Controllers.Sfx)
			Sfx.Play("Click", 0.5)
			onClick()
		end)
	end
	return button
end

-- Painel padrão com título e botão de fechar.
function Kit.panel(root: GuiObject, title: string, size: UDim2, accent: Color3, onClose: () -> ()): (Frame, Frame)
	local panel = Kit.new("Frame", {
		Name = title,
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = size,
		BackgroundColor3 = Kit.Colors.Panel,
		BackgroundTransparency = 0.05,
		Visible = false,
		ZIndex = 20,
		Parent = root,
	}, {
		Kit.corner(20),
		Kit.stroke(accent, 3, 0.1),
	})
	Kit.new("Frame", {
		Name = "Header",
		Size = UDim2.new(1, 0, 0, 64),
		BackgroundColor3 = accent,
		ZIndex = 21,
		Parent = panel,
	}, {
		Kit.corner(20),
		Kit.new("UIGradient", { Color = ColorSequence.new(Color3.new(1, 1, 1), Color3.fromRGB(170, 170, 170)), Rotation = 90 }),
	})
	Kit.new("Frame", {
		Name = "HeaderFill",
		Position = UDim2.new(0, 0, 0, 44),
		Size = UDim2.new(1, 0, 0, 20),
		BackgroundColor3 = accent:Lerp(Color3.new(0, 0, 0), 0.25),
		BorderSizePixel = 0,
		ZIndex = 21,
		Parent = panel,
	})
	Kit.label({
		Size = UDim2.new(1, -80, 0, 64),
		Position = UDim2.fromOffset(24, 0),
		Text = title,
		Font = Kit.TitleFont,
		TextSize = 34,
		TextXAlignment = Enum.TextXAlignment.Left,
		ZIndex = 22,
		Outline = "thick",
		Parent = panel,
	})
	local close = Kit.button("X", Kit.Colors.Red, UDim2.fromOffset(46, 46), onClose, 26)
	close.AnchorPoint = Vector2.new(1, 0)
	close.Position = UDim2.new(1, -10, 0, 9)
	close.ZIndex = 23
	close.Parent = panel

	local body = Kit.new("Frame", {
		Name = "Body",
		Position = UDim2.fromOffset(0, 64),
		Size = UDim2.new(1, 0, 1, -64),
		BackgroundTransparency = 1,
		ZIndex = 21,
		Parent = panel,
	}, { Kit.padding(16) })
	return panel, body
end

function Kit.showPanel(panel: GuiObject)
	panel.Visible = true
	local scale = scaleOf(panel)
	scale.Scale = 0.85
	TweenService:Create(scale, TweenInfo.new(0.28, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

function Kit.hidePanel(panel: GuiObject)
	panel.Visible = false
end

-- Cria a ScreenGui e um quadro raiz que escala a interface conforme o tamanho da tela
-- (a interface é desenhada para 1280x800 e se adapta a celular e monitor grande).
function Kit.createRoot(name: string): (ScreenGui, Frame)
	local player = Players.LocalPlayer
	local gui = Kit.new("ScreenGui", {
		Name = name,
		ResetOnSpawn = false,
		IgnoreGuiInset = false,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
		Parent = player:WaitForChild("PlayerGui"),
	})
	local root = Kit.new("Frame", {
		Name = "Root",
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		BackgroundTransparency = 1,
		Parent = gui,
	})
	local uiScale = Kit.new("UIScale", { Parent = root })

	local function refresh()
		local camera = Workspace.CurrentCamera
		if not camera then
			return
		end
		local viewport = camera.ViewportSize
		local scale = math.clamp(math.min(viewport.X / DESIGN_SIZE.X, viewport.Y / DESIGN_SIZE.Y), 0.5, 1.25)
		uiScale.Scale = scale
		root.Size = UDim2.fromScale(1 / scale, 1 / scale)
	end
	refresh()
	local function watchCamera()
		local camera = Workspace.CurrentCamera
		if camera then
			camera:GetPropertyChangedSignal("ViewportSize"):Connect(refresh)
		end
		refresh()
	end
	watchCamera()
	Workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(watchCamera)

	return gui, root
end

return Kit
