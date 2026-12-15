-- GrimoireSync 0.9.2 : progression, inventaire, quetes et metiers en lecture seule.
local addon, scan = CreateFrame("Frame"), CreateFrame("Frame")
local pendingInventory = false
local trackedQuestIDs={79976} -- fallback si l'API de liste complete n'est pas disponible

local function safe(fn, ...)
  if type(fn) ~= "function" then return nil end
  local values={pcall(fn,...)}
  if values[1] then return unpack(values,2) end
end
local function enc(v)
  return (tostring(v or ""):gsub("[^%w%-%._ ]",function(c)return string.format("%%%02X",string.byte(c))end))
end
local function now() return (type(time)=="function" and safe(time)) or 0 end
local function bagSlots(bag)
  if C_Container and C_Container.GetContainerNumSlots then return safe(C_Container.GetContainerNumSlots,bag) or 0 end
  return safe(GetContainerNumSlots,bag) or 0
end
local function bagItem(bag,slot)
  local link,count,quality,itemID
  if C_Container and C_Container.GetContainerItemInfo then
    local info=safe(C_Container.GetContainerItemInfo,bag,slot)
    if type(info)=="table" then link,count,quality,itemID=info.hyperlink,info.stackCount,info.quality,info.itemID end
  else
    local _,n,_,q,_,_,l=safe(GetContainerItemInfo,bag,slot); link,count,quality=l,n,q
  end
  if not link and type(GetContainerItemLink)=="function" then link=safe(GetContainerItemLink,bag,slot) end
  if not itemID and link then itemID=tonumber(link:match("item:(%d+)")) end
  if not itemID then return nil end
  local name,_,itemQuality,_,_,_,_,_,_,_,vendor=safe(GetItemInfo,itemID)
  return {id=itemID,count=count or 1,bag=bag,slot=slot,quality=quality or itemQuality or 0,vendor=vendor or 0,name=name or ("Objet "..itemID)}
end
local function captureInventory()
  GrimoireSyncDB.inventory={}
  for bag=0,4 do for slot=1,bagSlots(bag) do
    local item=bagItem(bag,slot); if item then table.insert(GrimoireSyncDB.inventory,item) end
  end end
  GrimoireSyncDB.inventoryTimestamp=now()
end
local function captureEquipment()
  GrimoireSyncDB.equipment={}
  for slot=1,19 do
    local link=safe(GetInventoryItemLink,"player",slot)
    local itemID=link and tonumber(link:match("item:(%d+)"))
    if itemID then
      local itemAPI=C_Item or {}
      local name,_,quality=safe(itemAPI.GetItemInfo or GetItemInfo,link)
      local stats=safe(itemAPI.GetItemStats,link) or safe(GetItemStats,link)
      local record={id=itemID,slot=slot,quality=quality or 0,name=name or link:match("%[([^%]]+)%]") or ("Objet "..itemID),link=link}
      if type(stats)=="table" then
        record.stats={}
        for stat,value in pairs(stats) do
          if type(stat)=="string" and type(value)=="number" then record.stats[stat]=value end
        end
      end
      table.insert(GrimoireSyncDB.equipment,record)
    end
  end
end
local function captureQuestFlags()
  GrimoireSyncDB.completedTrackedQuests=GrimoireSyncDB.completedTrackedQuests or {}
  local list,api=nil,nil
  if C_QuestLog and type(C_QuestLog.GetAllCompletedQuestIDs)=="function" then
    list=safe(C_QuestLog.GetAllCompletedQuestIDs)
    if type(list)=="table" then api="C_QuestLog.GetAllCompletedQuestIDs" end
  end
  if type(list)~="table" and type(GetQuestsCompleted)=="function" then
    list=safe(GetQuestsCompleted)
    if type(list)=="table" then api="GetQuestsCompleted" end
  end
  if type(list)=="table" then
    local fresh,n={},0
    -- Newer clients return arrays of quest IDs; older ones return { [questID]=true }.
    for id,yes in pairs(list) do
      local questID=type(yes)=="number" and tonumber(yes) or (yes and tonumber(id))
      if questID and questID>0 and questID<10000000 then
        fresh[questID]=true
        n=n+1
        if n>=10000 then break end
      end
    end
    GrimoireSyncDB.completedTrackedQuests=fresh
    GrimoireSyncDB.questAPI=api or "completedList"
  else
    for _,id in ipairs(trackedQuestIDs) do
      if type(IsQuestFlaggedCompleted)=="function" and safe(IsQuestFlaggedCompleted,id) then
        GrimoireSyncDB.completedTrackedQuests[id]=true
      end
    end
    GrimoireSyncDB.questAPI=type(IsQuestFlaggedCompleted)=="function" and "IsQuestFlaggedCompleted" or "unavailable"
  end
end

local function captureQuestLog()
  local entries,status={}, "unavailable"
  local count=nil
  if C_QuestLog and type(C_QuestLog.GetNumQuestLogEntries)=="function" and type(C_QuestLog.GetInfo)=="function" then
    count=safe(C_QuestLog.GetNumQuestLogEntries)
    if type(count)=="number" then
      status="C_QuestLog.GetInfo"
      for i=1,math.min(count,100) do
        local info=safe(C_QuestLog.GetInfo,i)
        if type(info)=="table" and not info.isHeader then
          local id=tonumber(info.questID)
          if id and id>0 and id<10000000 then
            entries[#entries+1]={id=id,title=tostring(info.title or ("Quest "..id)),complete=info.isComplete==true}
          end
        end
      end
    end
  end
  if status=="unavailable" and type(GetNumQuestLogEntries)=="function" and type(GetQuestLogTitle)=="function" then
    count=safe(GetNumQuestLogEntries)
    if type(count)=="number" then
      status="GetQuestLogTitle"
      for i=1,math.min(count,100) do
        local title,level,tag,group,isHeader,collapsed,isComplete,frequency,id=safe(GetQuestLogTitle,i)
        if not isHeader and type(title)=="string" then
          id=tonumber(id) or (type(GetQuestLogQuestID)=="function" and safe(GetQuestLogQuestID,i))
          if tonumber(id) and tonumber(id)>0 then
            entries[#entries+1]={id=tonumber(id),title=title,complete=isComplete==true}
          end
        end
      end
    end
  end
  GrimoireSyncDB.activeQuests=entries
  GrimoireSyncDB.questLogAPI=status
end

local function captureProfessions()
  local previous=GrimoireSyncDB.professions or {}
  local result={}
  local count=safe(GetNumSkillLines) or 0
  local known={Alchemy=true,Blacksmithing=true,Enchanting=true,Engineering=true,Leatherworking=true,Tailoring=true,Cooking=true,["First Aid"]=true,Fishing=true,Mining=true,Herbalism=true,Skinning=true,Alchimie=true,Forge=true,Enchantement=true,Ingenierie=true,["Ingénierie"]=true,["Travail du cuir"]=true,Couture=true,Cuisine=true,["Premiers secours"]=true,["Pêche"]=true,Peche=true,Minage=true,Herboristerie=true,["Dépeçage"]=true,Depecage=true}
  for i=1,count do
    local name,isHeader,_,rank,_,_,maximum=safe(GetSkillLineInfo,i)
    if name and not isHeader and known[tostring(name)] and tonumber(rank) and tonumber(maximum) then
      result[tostring(name)]={rank=tonumber(rank),maximum=tonumber(maximum)}
    end
  end
  if next(result) then GrimoireSyncDB.professions=result
  else GrimoireSyncDB.professions=previous end
end
-- Les recettes restent locales et isolées par personnage. Le payload GF6
-- ne change pas : les imports La Binch et les vieux exports restent lisibles.
local recipeProfessions={
  ["Travail du cuir"]="leatherworking", Leatherworking="leatherworking",
  Cuisine="cooking", Cooking="cooking",
}
local recipeWindowOpen, pendingRecipes=false,false
local function isRecipeFrameVisible()
  return safe(ProfessionsFrame and ProfessionsFrame.IsShown,ProfessionsFrame)
    or safe(TradeSkillFrame and TradeSkillFrame.IsShown,TradeSkillFrame)
end
local function captureRecipes(manual)
  if (not manual and not recipeWindowOpen and not isRecipeFrameVisible()) or not GrimoireSyncDB or not GrimoireSyncDB.lastCharacter then return false end
  local api=C_TradeSkillUI or {}
  if safe(api.IsTradeSkillLinked) or safe(api.IsTradeSkillGuild) or safe(IsTradeSkillLinked) then return false end
  local name,rank,maximum=safe(GetTradeSkillLine)
  local function useProfessionInfo(info)
    if type(info)~="table" then return false end
    local candidate=recipeProfessions[info.parentProfessionName] and info.parentProfessionName or info.professionName
    if not recipeProfessions[candidate] then return false end
    name,rank,maximum=candidate,info.skillLevel or rank,info.maxSkillLevel or maximum
    return true
  end
  if not useProfessionInfo(safe(api.GetBaseProfessionInfo)) then
    useProfessionInfo(safe(api.GetChildProfessionInfo))
  end
  if not recipeProfessions[name] then
    local _,label,skill,cap=safe(api.GetTradeSkillLine)
    if recipeProfessions[label] then name,rank,maximum=label,skill,cap end
  end
  local profession=recipeProfessions[name]
  if not profession then return false end
  local rows={}
  local seen={}
  local ids=safe(api.GetAllRecipeIDs)
  local complete=type(ids)=="table" and #ids>0
  local function add(row)
    if type(row.name)~="string" or row.name=="" then return end
    local key=tostring(row.recipeID or row.name)
    if seen[key] then return end
    seen[key]=true
    rows[#rows+1]=row
  end
  if complete then
    for _,id in ipairs(ids) do
      local recipe=safe(api.GetRecipeInfo,id)
      if type(recipe)~="table" or recipe.learned==nil then
        complete=false
      elseif recipe.learned and not recipe.isRecraft then
        local output=safe(api.GetRecipeItemLink,id)
        local schematic=safe(api.GetRecipeSchematic,id,false)
        local materials={}
        if type(schematic)=="table" then
          for _,slot in ipairs(schematic.reagentSlotSchematics or {}) do
            local options=slot.reagents or {}
            local mat=#options==1 and options[1] or nil
            if mat and mat.itemID and tonumber(slot.quantityRequired) and slot.quantityRequired>0 and not slot.isOptional then
              local label=safe((C_Item or {}).GetItemNameByID,mat.itemID)
              materials[#materials+1]={itemID=mat.itemID,count=slot.quantityRequired,name=label}
            end
          end
        end
        add({name=recipe.name,recipeID=id,itemID=output and tonumber(output:match("item:(%d+)")) or (type(schematic)=="table" and schematic.outputItemID or nil),materials=materials})
      end
    end
  end
  if #rows==0 then
    complete=false
    local count=safe(GetNumTradeSkills) or 0
    for index=1,count do
      local label,difficulty=safe(GetTradeSkillInfo,index)
      if label and difficulty~="header" and difficulty~="subheader" and difficulty~="unavailable" then
        local output=safe(GetTradeSkillItemLink,index)
        local recipe=safe(GetTradeSkillRecipeLink,index)
        local materials={}
        for reagent=1,(safe(GetTradeSkillNumReagents,index) or 0) do
          local mat,_,required=safe(GetTradeSkillReagentInfo,index,reagent)
          local link=safe(GetTradeSkillReagentItemLink,index,reagent)
          if mat and tonumber(required) then
            materials[#materials+1]={name=mat,count=tonumber(required),itemID=link and tonumber(link:match("item:(%d+)"))}
          end
        end
        add({name=label,difficulty=difficulty,itemID=output and tonumber(output:match("item:(%d+)")),recipeID=recipe and tonumber(recipe:match("enchant:(%d+)") or recipe:match("spell:(%d+)")),materials=materials})
      end
    end
  end
  if #rows==0 then return false end
  table.sort(rows,function(a,b)return a.name<b.name end)
  local character=GrimoireSyncDB.characters[GrimoireSyncDB.lastCharacter]
  if not character then return false end
  character.recipeBooks=character.recipeBooks or {}
  character.recipeBooks[profession]={name=name,rank=tonumber(rank),maximum=tonumber(maximum),capturedAt=now(),coverage=complete and "known" or "visible",recipes=rows}
  return true
end
local function queueRecipes()
  if pendingRecipes then return end
  if C_Timer and C_Timer.After then
    pendingRecipes=true
    C_Timer.After(0.35,function() pendingRecipes=false;captureRecipes() end)
  else captureRecipes() end
end

local function rebuildPayload()
  local c=GrimoireSyncDB.characters and GrimoireSyncDB.characters[GrimoireSyncDB.lastCharacter or ""] or {}
  local character=table.concat({enc(c.name),enc(c.realm),tonumber(c.level) or 0,enc(c.classToken),enc(c.raceToken),enc(c.faction),enc(c.zone),tonumber(c.gold) or 0,tonumber(c.timestamp) or 0,tonumber(c.xp) or 0,tonumber(c.xpMax) or 0,tonumber(c.restedXP) or 0},",")
  local inventory={}
  for _,item in ipairs(GrimoireSyncDB.inventory or {}) do
    inventory[#inventory+1]=table.concat({item.id,item.count,item.bag,item.slot,item.quality,item.vendor,enc(item.name)},",")
  end
  local equipment={}
  for _,item in ipairs(GrimoireSyncDB.equipment or {}) do
    equipment[#equipment+1]=table.concat({item.id,item.slot,item.quality,enc(item.name)},",")
  end
  local auctions={}
  for _,item in ipairs((GrimoireSyncDB.auction and GrimoireSyncDB.auction.items) or {}) do
    auctions[#auctions+1]=table.concat({item.id,item.count,item.buyout,item.unit,enc(item.name)},",")
  end
  local ah=GrimoireSyncDB.auction or {}
  local ahMeta=table.concat({enc(ah.realm),enc(ah.faction),tonumber(ah.timestamp) or 0,tonumber(ah.total) or 0},",")
  local prof={};for name,skill in pairs(GrimoireSyncDB.professions or {}) do prof[#prof+1]=table.concat({enc(name),tonumber(skill.rank) or 0,tonumber(skill.maximum) or 0},",") end
  table.sort(prof)
  local q={};for id,yes in pairs(GrimoireSyncDB.completedTrackedQuests or {}) do if yes then q[#q+1]=tonumber(id) end end
  table.sort(q)
  for i=1,#q do q[i]=tostring(q[i]) end
  local active={}
  for _,item in ipairs(GrimoireSyncDB.activeQuests or {}) do
    active[#active+1]=table.concat({tonumber(item.id) or 0,enc(item.title),item.complete and 1 or 0},",")
  end
  GrimoireSyncDB.payload="GF6|C:"..character.."|P:"..table.concat(prof,";").."|Q:"..table.concat(q,";").."|L:"..table.concat(active,";").."|LS:"..enc(GrimoireSyncDB.questLogAPI or "unavailable").."|I:"..table.concat(inventory,";").."|E:"..table.concat(equipment,";").."|AH:"..ahMeta.."|A:"..table.concat(auctions,";")
end
local function capture()
  GrimoireSyncDB=type(GrimoireSyncDB)=="table" and GrimoireSyncDB or {}
  local name,realm=safe(UnitFullName,"player"); if not name then name=safe(UnitName,"player") end
  realm=realm or safe(GetRealmName) or "Unknown"
  local class,classToken=safe(UnitClass,"player"); local race,raceToken=safe(UnitRace,"player")
  local zone=safe(GetRealZoneText) or safe(GetZoneText) or "Unknown"
  local build,buildNumber,_,interfaceVersion=safe(GetBuildInfo); local key=tostring(name or "Unknown").."-"..tostring(realm)
  GrimoireSyncDB.schema=6; GrimoireSyncDB.lastCharacter=key; GrimoireSyncDB.characters=GrimoireSyncDB.characters or {}
  local previous=GrimoireSyncDB.characters[key]
  GrimoireSyncDB.characters[key]={name=name or "Unknown",realm=realm,level=safe(UnitLevel,"player") or 0,class=class or "Unknown",classToken=classToken or "UNKNOWN",race=race or "Unknown",raceToken=raceToken or "UNKNOWN",faction=safe(UnitFactionGroup,"player") or "Unknown",zone=zone,gold=safe(GetMoney) or 0,xp=safe(UnitXP,"player") or 0,xpMax=safe(UnitXPMax,"player") or 0,restedXP=safe(GetXPExhaustion) or 0,client=build or "Unknown",build=buildNumber or "",interface=tonumber(interfaceVersion) or 0,timestamp=now()}
  GrimoireSyncDB.characters[key].recipeBooks=previous and previous.recipeBooks
  captureInventory(); captureEquipment(); captureProfessions(); captureQuestFlags(); captureQuestLog(); rebuildPayload()
end
-- Capture XP legere : ne rescane pas les sacs et quetes a chaque gain d'XP.
-- /reload persiste les SavedVariables sur disque, un import navigateur reste requis.
local function captureXP()
  if type(GrimoireSyncDB)~="table" then return end
  local key=GrimoireSyncDB.lastCharacter
  local c=key and GrimoireSyncDB.characters and GrimoireSyncDB.characters[key]
  if type(c)~="table" then return end
  local current=safe(UnitXP,"player")
  local maximum=safe(UnitXPMax,"player")
  if type(current)=="number" and type(maximum)=="number" and maximum>0 and current>=0 and current<=maximum then
    c.xp=current
    c.xpMax=maximum
    c.restedXP=safe(GetXPExhaustion) or 0
    c.timestamp=now()
    GrimoireSyncDB.xpStatus="ok"
  else
    -- Zero seul ne signifie pas absence de donnees; ne pas faire croire
    -- qu'une valeur estimee est une XP vraiment synchronisee.
    c.xp=nil
    c.xpMax=nil
    GrimoireSyncDB.xpStatus="unavailable"
  end
  rebuildPayload()
end

local function finishAuction(items)
  GrimoireSyncDB.auction={realm=safe(GetRealmName) or "Unknown",faction=safe(UnitFactionGroup,"player") or "Unknown",timestamp=now(),items=items or {},total=#(items or {})}
  rebuildPayload()
  print("|cffd9b56cGrimoireSync|r : scan termine, "..#(items or {}).." annonces observees. /reload pour les transmettre au compagnon.")
end
local function readReplicate()
  local items={}; local total=C_AuctionHouse and safe(C_AuctionHouse.GetNumReplicateItems) or 0
  for i=0,(tonumber(total) or 0)-1 do
    local name,_,count,_,_,_,_,_,_,buyout,_,_,_,_,_,_,id=safe(C_AuctionHouse.GetReplicateItemInfo,i)
    local link=safe(C_AuctionHouse.GetReplicateItemLink,i)
    id=tonumber(id) or (link and tonumber(link:match("item:(%d+)")))
    if id and buyout and buyout>0 then
      name=name or safe(GetItemInfo,id) or ("Objet "..id); count=tonumber(count) or 1
      items[#items+1]={id=id,count=count,buyout=buyout,unit=math.floor(buyout/math.max(1,count)),name=name}
    end
  end
  finishAuction(items)
end
local function readLegacy()
  local items={}; local total=safe(GetNumAuctionItems,"list") or 0
  for i=1,(tonumber(total) or 0) do
    local name,_,count,_,_,_,_,_,_,buyout=safe(GetAuctionItemInfo,"list",i)
    local link=safe(GetAuctionItemLink,"list",i); local id=link and tonumber(link:match("item:(%d+)"))
    if id and buyout and buyout>0 then count=tonumber(count) or 1; items[#items+1]={id=id,count=count,buyout=buyout,unit=math.floor(buyout/math.max(1,count)),name=name or ("Objet "..id)} end
  end
  finishAuction(items)
end
local function startAuctionScan()
  if not AuctionHouseFrame and not AuctionFrame then print("|cffff7777GrimoireSync|r : ouvre d'abord l'hotel des ventes."); return end
  if C_AuctionHouse and C_AuctionHouse.ReplicateItems then
    local ok=safe(C_AuctionHouse.ReplicateItems); if ok==false then print("|cffffcc66GrimoireSync|r : scan indisponible pour le moment (limite du serveur)."); return end
    print("|cffd9b56cGrimoireSync|r : scan de l'hotel des ventes lance...")
  elseif type(QueryAuctionItems)=="function" then safe(QueryAuctionItems,"",nil,nil,0,false,nil,true); print("|cffd9b56cGrimoireSync|r : scan classique lance...")
  else print("|cffff7777GrimoireSync|r : API de scan inconnue. Utilise /grimoire debug.") end
end

for _,event in ipairs({"PLAYER_LOGIN","PLAYER_LEVEL_UP","PLAYER_XP_UPDATE","UPDATE_EXHAUSTION","ZONE_CHANGED_NEW_AREA","PLAYER_MONEY","BAG_UPDATE_DELAYED","PLAYER_LOGOUT","QUEST_TURNED_IN","QUEST_LOG_UPDATE","SKILL_LINES_CHANGED","PLAYER_EQUIPMENT_CHANGED","GET_ITEM_INFO_RECEIVED","TRADE_SKILL_SHOW","TRADE_SKILL_UPDATE","TRADE_SKILL_LIST_UPDATE","TRADE_SKILL_DATA_SOURCE_CHANGED","TRADE_SKILL_CLOSE"}) do
  -- Custom clients may omit individual events: skip them rather than abort loading.
  pcall(addon.RegisterEvent,addon,event)
end
addon:SetScript("OnEvent",function(_,event,unit)
  if event=="PLAYER_XP_UPDATE" or event=="UPDATE_EXHAUSTION" then
    captureXP()
  elseif event=="TRADE_SKILL_SHOW" then
    recipeWindowOpen=true; queueRecipes()
  elseif event=="TRADE_SKILL_CLOSE" then
    recipeWindowOpen=false
  elseif event=="TRADE_SKILL_UPDATE" or event=="TRADE_SKILL_LIST_UPDATE" or event=="TRADE_SKILL_DATA_SOURCE_CHANGED" then
    if recipeWindowOpen or isRecipeFrameVisible() then queueRecipes() end
  elseif event=="GET_ITEM_INFO_RECEIVED" then
    if unit and GrimoireSyncDB and GrimoireSyncDB.equipment then
      for _,item in ipairs(GrimoireSyncDB.equipment) do
        if item.id==unit and (item.stats==nil or item.quality==0) then captureEquipment();rebuildPayload();break end
      end
    end
  elseif event=="PLAYER_LOGOUT" then
    captureRecipes(); capture()
  elseif event=="BAG_UPDATE_DELAYED" and C_Timer and C_Timer.After then
    if pendingInventory then return end; pendingInventory=true
    C_Timer.After(0.5,function()pendingInventory=false;capture()end)
  else capture() end
end)
-- WoW Forever 1.6.0.1 does not expose AUCTION_ITEM_LIST_UPDATE.
-- Register supported auction events defensively; a missing optional event
-- must never prevent the slash command and character capture from loading.
local function registerOptionalEvent(frame,event)
  local ok=pcall(frame.RegisterEvent,frame,event)
  return ok
end
registerOptionalEvent(scan,"REPLICATE_ITEM_LIST_UPDATE")
scan:SetScript("OnEvent",function(_,event)if event=="REPLICATE_ITEM_LIST_UPDATE" then readReplicate() else readLegacy() end end)

SLASH_GRIMOIRESYNC1="/grimoire"
SlashCmdList.GRIMOIRESYNC=function(message)
  message=(message or ""):lower():match("^%s*(.-)%s*$")
  if message=="scan" then startAuctionScan(); return end
  capture()
  if message=="metiers" then
    if captureRecipes(true) then
      print("|cffd9b56cGrimoireSync|r : recettes enregistrées. Tape /reload pour écrire le fichier.")
    else
      local api=C_TradeSkillUI or {}
      local ids=safe(api.GetAllRecipeIDs)
      local base=safe(api.GetBaseProfessionInfo)
      local child=safe(api.GetChildProfessionInfo)
      print("|cffd9b56cGrimoireSync|r : aucune recette. Garde la fenêtre ouverte. Lignes="..tostring(safe(GetNumTradeSkills) or 0)..", IDs="..(type(ids)=="table" and #ids or 0)..", métier="..tostring(safe(GetTradeSkillLine) or (type(base)=="table" and base.professionName) or (type(child)=="table" and child.parentProfessionName) or "non détecté"))
    end
    return
  end
  if message=="debug" then print("GrimoireSync schema="..tostring(GrimoireSyncDB.schema).." quetes="..tostring((function()local n=0 for _ in pairs(GrimoireSyncDB.completedTrackedQuests or {}) do n=n+1 end return n end)()).." API_QUETES="..tostring(GrimoireSyncDB.questAPI).." JOURNAL="..tostring(GrimoireSyncDB.questLogAPI).." ACTIVES="..tostring(#(GrimoireSyncDB.activeQuests or {})).." inventaire="..tostring(#(GrimoireSyncDB.inventory or {})).." API_AH="..tostring(C_AuctionHouse and C_AuctionHouse.ReplicateItems~=nil).." XP="..tostring(safe(UnitXP,"player")).."/"..tostring(safe(UnitXPMax,"player")).." statut="..tostring(GrimoireSyncDB.xpStatus or "capture initiale")); return end
  print("|cffd9b56cGrimoireSync|r : "..tostring(GrimoireSyncDB.lastCharacter)..", "..#(GrimoireSyncDB.inventory or {}).." piles dans les sacs.")
  print("|cffd9b56cGrimoireSync|r : ouvre l'hotel des ventes puis tape |cffffffff/grimoire scan|r. /reload enregistre les donnees.")
end


