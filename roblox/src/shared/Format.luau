-- Formatação de números e tempo no padrão brasileiro.

local Format = {}

function Format.Thousands(n: number): string
	local s = tostring(math.floor(math.abs(n)))
	local out = s:reverse():gsub("(%d%d%d)", "%1."):reverse()
	if out:sub(1, 1) == "." then
		out = out:sub(2)
	end
	return (if n < 0 then "-" else "") .. out
end

local UNITS = { { 1e12, "T" }, { 1e9, "B" }, { 1e6, "M" }, { 1e3, "K" } }

-- 1234 -> "1.234" | 45678 -> "45,6K" | 2500000 -> "2,5M"
function Format.Short(n: number): string
	if math.abs(n) < 10000 then
		return Format.Thousands(n)
	end
	for _, unit in UNITS do
		if math.abs(n) >= unit[1] then
			local value = math.floor(n / unit[1] * 10) / 10
			local str
			if value >= 100 or value == math.floor(value) then
				str = string.format("%d", math.floor(value))
			else
				str = (string.format("%.1f", value):gsub("%.", ","))
			end
			return str .. unit[2]
		end
	end
	return tostring(n)
end

function Format.Time(seconds: number): string
	seconds = math.max(0, math.floor(seconds))
	return string.format("%02d:%02d", seconds // 60, seconds % 60)
end

return Format
