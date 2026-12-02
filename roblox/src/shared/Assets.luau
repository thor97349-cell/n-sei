-- Acha e prepara os modelos importados do Blender.
-- Eles ficam em ReplicatedStorage > Assets (qualquer subpasta), com o mesmo nome do Blender.
-- Se um modelo não existir, quem chamou usa a versão provisória feita com peças.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local GameConfig = require(script.Parent.Config.GameConfig)

local Assets = {}

function Assets.Find(name: string): Instance?
	local folder = ReplicatedStorage:FindFirstChild("Assets")
	if not folder then
		return nil
	end
	local found = folder:FindFirstChild(name, true)
	if found and (found:IsA("BasePart") or found:IsA("Model")) then
		return found
	end
	return nil
end

function Assets.Has(name: string): boolean
	return Assets.Find(name) ~= nil
end

local function referencePart(instance: Instance): BasePart?
	if instance:IsA("BasePart") then
		return instance
	end
	local model = instance :: Model
	if model.PrimaryPart then
		return model.PrimaryPart
	end
	return model:FindFirstChildWhichIsA("BasePart", true)
end

-- Clona um ou mais modelos (mantendo a posição relativa entre eles), escala para que a
-- maior medida da peça principal seja `targetSize` e devolve:
--   model: Model com tudo dentro
--   frame: CFrame "de frente" do modelo (centro da peça principal, -Z = frente)
function Assets.CloneScaled(names: { string }, targetSize: number): (Model?, CFrame?)
	local model = Instance.new("Model")
	local main: BasePart? = nil
	for index, name in names do
		local source = Assets.Find(name)
		if source then
			local clone = source:Clone()
			if index == 1 then
				main = referencePart(clone)
			end
			if clone:IsA("Model") then
				for _, child in clone:GetChildren() do
					child.Parent = model
				end
				clone:Destroy()
			else
				clone.Parent = model
			end
		elseif index == 1 then
			model:Destroy()
			return nil, nil
		end
	end
	if not main then
		main = model:FindFirstChildWhichIsA("BasePart", true)
	end
	if not main then
		model:Destroy()
		return nil, nil
	end

	for _, part in model:GetDescendants() do
		if part:IsA("BasePart") then
			part.Anchored = true
		end
	end

	model.PrimaryPart = main
	local size = main.Size
	local longest = math.max(size.X, size.Y, size.Z)
	if longest > 0 then
		model:ScaleTo(model:GetScale() * targetSize / longest)
	end
	model.PrimaryPart = nil

	local yaw = CFrame.Angles(0, math.rad(GameConfig.AssetYawOffset), 0)
	local frame = CFrame.new(main.Position) * main.CFrame.Rotation * yaw
	return model, frame
end

return Assets
