-- Garante que só um painel (Loja, Bestiário...) fique aberto por vez.

local Panels = {}

local registry: { [string]: { Open: () -> (), Close: () -> () } } = {}
local current: string? = nil

function Panels.Register(name: string, open: () -> (), close: () -> ())
	registry[name] = { Open = open, Close = close }
end

function Panels.Open(name: string)
	if current and current ~= name and registry[current] then
		registry[current].Close()
	end
	current = name
	if registry[name] then
		registry[name].Open()
	end
end

function Panels.Close(name: string?)
	local target = name or current
	if target and registry[target] then
		registry[target].Close()
	end
	if target == current then
		current = nil
	end
end

function Panels.Toggle(name: string)
	if current == name then
		Panels.Close(name)
	else
		Panels.Open(name)
	end
end

function Panels.IsOpen(name: string): boolean
	return current == name
end

return Panels
