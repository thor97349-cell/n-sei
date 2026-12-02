-- Cria (no servidor) ou encontra (no cliente) todos os RemoteEvents/RemoteFunctions.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local DEFINITIONS = {
	-- cliente -> servidor
	RequestDive = "RemoteEvent",
	BuyUpgrade = "RemoteFunction",
	GetBestiary = "RemoteFunction",
	-- servidor -> cliente
	CatchResult = "RemoteEvent",
	DiveResult = "RemoteEvent",
	Notify = "RemoteEvent",
	BestiarySync = "RemoteEvent",
}

local Remotes = {}
local isServer = RunService:IsServer()
local folder

if isServer then
	folder = ReplicatedStorage:FindFirstChild("Remotes")
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = "Remotes"
	end
	for name, className in DEFINITIONS do
		if not folder:FindFirstChild(name) then
			local remote = Instance.new(className)
			remote.Name = name
			remote.Parent = folder
		end
	end
	folder.Parent = ReplicatedStorage
else
	folder = ReplicatedStorage:WaitForChild("Remotes")
end

for name in DEFINITIONS do
	Remotes[name] = if isServer then folder:FindFirstChild(name) else folder:WaitForChild(name)
end

return Remotes
