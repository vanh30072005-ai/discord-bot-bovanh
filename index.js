require("dotenv").config();
const {Client,GatewayIntentBits,PermissionsBitField,SlashCommandBuilder,REST,Routes}=require("discord.js");
const fs=require("fs");

const client=new Client({intents:[
  GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,
  GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent
]});

const DATA="data.json";
let data={configs:{},warns:{}};
try{data=JSON.parse(fs.readFileSync(DATA,"utf8"));}catch{}
function save(){fs.writeFileSync(DATA,JSON.stringify(data,null,2));}
function cfg(gid){data.configs[gid]??={log:null,limit:6,timeout:5};return data.configs[gid];}
async function log(guild,text){const id=cfg(guild.id).log;if(id){const ch=guild.channels.cache.get(id);if(ch) ch.send(text).catch(()=>{});}}
function isMod(i){return i.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages);}

const commands=[
 new SlashCommandBuilder().setName("help").setDescription("Xem danh sách lệnh"),
 new SlashCommandBuilder().setName("ban").setDescription("Ban thành viên").addUserOption(o=>o.setName("user").setDescription("Thành viên").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Lý do")),
 new SlashCommandBuilder().setName("kick").setDescription("Kick thành viên").addUserOption(o=>o.setName("user").setDescription("Thành viên").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Lý do")),
 new SlashCommandBuilder().setName("mute").setDescription("Timeout thành viên").addUserOption(o=>o.setName("user").setDescription("Thành viên").setRequired(true)).addIntegerOption(o=>o.setName("minutes").setDescription("Phút").setRequired(true).setMinValue(1).setMaxValue(40320)),
 new SlashCommandBuilder().setName("warn").setDescription("Cảnh cáo").addUserOption(o=>o.setName("user").setDescription("Thành viên").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Lý do").setRequired(true)),
 new SlashCommandBuilder().setName("clear").setDescription("Xóa tin nhắn").addIntegerOption(o=>o.setName("amount").setDescription("1-100").setRequired(true).setMinValue(1).setMaxValue(100)),
 new SlashCommandBuilder().setName("serverinfo").setDescription("Thông tin server"),
 new SlashCommandBuilder().setName("setup").setDescription("Cấu hình bot").addChannelOption(o=>o.setName("logs").setDescription("Kênh log")).addIntegerOption(o=>o.setName("spam_limit").setDescription("Tin/5 giây").setMinValue(3).setMaxValue(20)).addIntegerOption(o=>o.setName("timeout").setDescription("Timeout anti-spam, phút").setMinValue(1).setMaxValue(60)),
 new SlashCommandBuilder().setName("repeat").setDescription("Gửi lặp tối đa 10 lần").addStringOption(o=>o.setName("message").setDescription("Nội dung").setRequired(true)).addIntegerOption(o=>o.setName("amount").setDescription("1-10").setRequired(true).setMinValue(1).setMaxValue(10)),
 new SlashCommandBuilder().setName("autospam").setDescription("Gửi tự động có giới hạn").addSubcommand(s=>s.setName("start").setDescription("Bắt đầu").addStringOption(o=>o.setName("message").setDescription("Nội dung").setRequired(true)).addIntegerOption(o=>o.setName("interval").setDescription("Giây, 10-3600").setRequired(true).setMinValue(10).setMaxValue(3600)).addIntegerOption(o=>o.setName("amount").setDescription("1-20").setRequired(true).setMinValue(1).setMaxValue(20))).addSubcommand(s=>s.setName("stop").setDescription("Dừng"))
].map(c=>c.toJSON());

const jobs=new Map(), spam=new Map();

client.once("ready",async()=>{
 console.log("ONLINE:",client.user.tag);
 const rest=new REST({version:"10"}).setToken(process.env.DISCORD_TOKEN);
 if(process.env.GUILD_ID) await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID,process.env.GUILD_ID),{body:commands});
});

client.on("interactionCreate",async i=>{
 if(!i.isChatInputCommand())return;
 try{
  if(i.commandName==="help") return i.reply("🛡️ **MODERATION BOT**\n`/ban` `/kick` `/mute` `/warn` `/clear` `/serverinfo` `/setup`\n🚫 Anti-spam tự động\n📢 `/repeat` và `/autospam` dành cho Mod.");
  if(!isMod(i) && ["ban","kick","mute","warn","clear","setup","repeat","autospam"].includes(i.commandName)) return i.reply({content:"❌ Bạn cần quyền **Manage Messages**.",ephemeral:true});
  if(i.commandName==="ban"){const m=await i.guild.members.fetch(i.options.getUser("user").id),r=i.options.getString("reason")||"Không có lý do";await m.ban({reason:r});await i.reply(`🔨 Đã ban **${m.user.tag}** | ${r}`);return log(i.guild,`🔨 ${i.user.tag} ban ${m.user.tag} | ${r}`);}
  if(i.commandName==="kick"){const m=await i.guild.members.fetch(i.options.getUser("user").id),r=i.options.getString("reason")||"Không có lý do";await m.kick(r);await i.reply(`👢 Đã kick **${m.user.tag}** | ${r}`);return log(i.guild,`👢 ${i.user.tag} kick ${m.user.tag} | ${r}`);}
  if(i.commandName==="mute"){const m=await i.guild.members.fetch(i.options.getUser("user").id),n=i.options.getInteger("minutes");await m.timeout(n*60000,"Moderator mute");return i.reply(`🔇 Đã timeout ${m} **${n} phút**.`);}
  if(i.commandName==="warn"){const u=i.options.getUser("user"),r=i.options.getString("reason"),k=i.guild.id+":"+u.id;data.warns[k]=(data.warns[k]||0)+1;save();return i.reply(`⚠️ ${u} bị warn. Tổng: **${data.warns[k]}** | ${r}`);}
  if(i.commandName==="clear"){const n=i.options.getInteger("amount");await i.channel.bulkDelete(n,true);return i.reply({content:`🧹 Đã xóa ${n} tin.`,ephemeral:true});}
  if(i.commandName==="serverinfo") return i.reply(`📊 **${i.guild.name}**\n👥 Thành viên: ${i.guild.memberCount}\n💬 Kênh: ${i.guild.channels.cache.size}\n🎭 Role: ${i.guild.roles.cache.size}`);
  if(i.commandName==="setup"){const c=cfg(i.guild.id),l=i.options.getChannel("logs"),limit=i.options.getInteger("spam_limit"),tm=i.options.getInteger("timeout");if(l)c.log=l.id;if(limit)c.limit=limit;if(tm)c.timeout=tm;save();return i.reply(`⚙️ Đã lưu. Anti-spam: **${c.limit} tin/5s**, timeout **${c.timeout} phút**.`);}
  if(i.commandName==="repeat"){const text=i.options.getString("message"),n=i.options.getInteger("amount");await i.reply({content:`📢 Gửi ${n} lần.`,ephemeral:true});for(let x=0;x<n;x++)await i.channel.send(text);return;}
  if(i.commandName==="autospam"){const key=i.guild.id+":"+i.channel.id,sub=i.options.getSubcommand();if(sub==="stop"){const j=jobs.get(key);if(!j)return i.reply({content:"Không có auto gửi.",ephemeral:true});clearInterval(j);jobs.delete(key);return i.reply("⏹️ Đã dừng.");}if(jobs.has(key))return i.reply({content:"⚠️ Kênh này đang chạy.",ephemeral:true});const text=i.options.getString("message"),interval=i.options.getInteger("interval"),amount=i.options.getInteger("amount");let n=0;const t=setInterval(async()=>{if(n>=amount){clearInterval(t);jobs.delete(key);return;}await i.channel.send(text).catch(()=>{});n++;},interval*1000);jobs.set(key,t);return i.reply({content:`▶️ Đã bật: ${amount} lần, mỗi ${interval}s.`,ephemeral:true});}
 }catch(e){console.error(e);if(!i.replied) i.reply({content:"❌ Có lỗi. Kiểm tra log Railway.",ephemeral:true});}
});

client.on("messageCreate",async m=>{
 if(m.author.bot||!m.guild)return;
 const c=cfg(m.guild.id),key=m.guild.id+":"+m.author.id,now=Date.now();
 let s=spam.get(key)||{times:[],last:"",repeat:0};
 s.times=s.times.filter(t=>now-t<5000);s.times.push(now);
 s.repeat=m.content===s.last?s.repeat+1:1;s.last=m.content;spam.set(key,s);
 if((s.times.length>c.limit||s.repeat>=4)&&!m.member.permissions.has(PermissionsBitField.Flags.ManageMessages)){
   await m.delete().catch(()=>{});s.times=[];s.repeat=0;
   await m.member.timeout(c.timeout*60000,"Anti-spam").catch(()=>{});
   await log(m.guild,`🚫 Anti-spam: ${m.author.tag} bị xử lý tại #${m.channel.name}.`);
 }
});
client.login(process.env.DISCORD_TOKEN);
