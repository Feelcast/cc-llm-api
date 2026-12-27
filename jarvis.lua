local url = "https://YOUR-PROJECT.vercel.app/api/ask"
local secret = "YOUR_MC_SECRET"

write("Ask AI: ")
local prompt = read()

local body = textutils.serializeJSON({
    prompt = prompt
    context = {your name is Jarvis}
    -- context = { sand = 1280 } -- optional extra data
})

local headers = {
    ["Content-Type"] = "application/json",
    ["x-api-key"] = secret
}

local response, err = http.post(url, body, headers)

if response then
    local data = textutils.unserializeJSON(response.readAll())
    response.close()
    if data and data.reply then
        print("\n" .. data.reply)
    else
        print("\nAPI Error: " .. textutils.serialize(data))
    end
else
    print("HTTP Error: " .. tostring(err))
end
