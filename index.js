require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  SlashCommandBuilder,
  REST,
  Routes
} = require("discord.js");

const fs = require("fs");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// ==================== DATA ====================

const DATA_FILE = "data.json";

let data = {
  configs: {},
  warns: {}
};

try {
  data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
} catch {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function save() {
  fs.writeFileSync(
    DATA_FILE,
    JSON.stringify(data, null, 2)
  );
}

function getConfig(guildId) {
  if (!data.configs[guildId]) {
    data.configs[guildId] = {
      logChannel: null,
      spamLimit: 6,
      spamTimeout: 5
    };

    save();
  }

  return data.configs[guildId];
}

async function sendLog(guild, text) {
  const config = getConfig(guild.id);

  if (!config.logChannel) return;

  const channel =
    guild.channels.cache.get(config.logChannel);

  if (channel) {
    channel.send(text).catch(() => {});
  }
}

// ==================== PERMISSION ====================

function isMod(interaction) {
  return interaction.memberPermissions?.has(
    PermissionsBitField.Flags.ManageMessages
  );
}

function isAdmin(interaction) {
  return interaction.memberPermissions?.has(
    PermissionsBitField.Flags.Administrator
  );
}

// ==================== SLASH COMMANDS ====================

const commands = [

  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Kiểm tra bot"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Xem danh sách lệnh"),

  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban thành viên")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Thành viên cần ban")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Lý do")
    ),

  new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Kick thành viên")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Thành viên cần kick")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Lý do")
    ),

  new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Timeout thành viên")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Thành viên")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("minutes")
        .setDescription("Số phút")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(40320)
    ),

  new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("Gỡ timeout")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Thành viên")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Cảnh cáo thành viên")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Thành viên")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Lý do")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("warns")
    .setDescription("Xem số lần cảnh cáo")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Thành viên")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Xóa tin nhắn")
    .addIntegerOption(option =>
      option
        .setName("amount")
        .setDescription("Số tin cần xóa")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    ),

  new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Khóa kênh hiện tại"),

  new SlashCommandBuilder()
    .setName("unlock")
    .setDescription("Mở khóa kênh hiện tại"),

  new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Đặt slowmode")
    .addIntegerOption(option =>
      option
        .setName("seconds")
        .setDescription("0 để tắt")
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(21600)
    ),

  new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("Xem thông tin server"),

  new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Cài đặt bot")
    .addChannelOption(option =>
      option
        .setName("logs")
        .setDescription("Kênh log")
    )
    .addIntegerOption(option =>
      option
        .setName("spam_limit")
        .setDescription("Số tin tối đa trong 5 giây")
        .setMinValue(3)
        .setMaxValue(20)
    )
    .addIntegerOption(option =>
      option
        .setName("timeout")
        .setDescription("Timeout anti-spam, phút")
        .setMinValue(1)
        .setMaxValue(60)
    ),

  new SlashCommandBuilder()
    .setName("repeat")
    .setDescription("Gửi lặp có giới hạn")
    .addStringOption(option =>
      option
        .setName("message")
        .setDescription("Nội dung")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("amount")
        .setDescription("Số lần, tối đa 10")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(10)
    ),

  new SlashCommandBuilder()
    .setName("autospam")
    .setDescription("Tự động gửi có giới hạn")
    .addSubcommand(sub =>
      sub
        .setName("start")
        .setDescription("Bắt đầu")
        .addStringOption(option =>
          option
            .setName("message")
            .setDescription("Nội dung")
            .setRequired(true)
        )
        .addIntegerOption(option =>
          option
            .setName("interval")
            .setDescription("Khoảng cách giây, tối thiểu 10")
            .setRequired(true)
            .setMinValue(10)
            .setMaxValue(3600)
        )
        .addIntegerOption(option =>
          option
            .setName("amount")
            .setDescription("Số lần, tối đa 20")
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(20)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("stop")
        .setDescription("Dừng")
    )

].map(command => command.toJSON());

// ==================== AUTO SPAM ====================

const autoSpamJobs = new Map();

// ==================== READY ====================

client.once("ready", async () => {

  console.log(
    `✅ BOT ONLINE: ${client.user.tag}`
  );

  console.log(
    `🏓 WebSocket: ${client.ws.ping}ms`
  );

  const rest = new REST({
    version: "10"
  }).setToken(
    process.env.DISCORD_TOKEN
  );

  try {

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      {
        body: commands
      }
    );

    console.log(
      "✅ Slash commands đã được đăng ký."
    );

  } catch (error) {

    console.error(
      "❌ Không đăng ký được Slash Commands:",
      error
    );

  }
});

// ==================== INTERACTIONS ====================

client.on(
  "interactionCreate",
  async interaction => {

    if (!interaction.isChatInputCommand())
      return;

    try {

      // ==================== PING ====================

      if (interaction.commandName === "ping") {

        return interaction.reply(
          `🏓 Pong!\nWebSocket: **${client.ws.ping}ms**`
        );

      }

      // ==================== HELP ====================

      if (interaction.commandName === "help") {

        return interaction.reply(
`🛡️ **SERVER MANAGEMENT BOT**

👮 **QUẢN LÝ**
/ban
/kick
/mute
/unmute
/warn
/warns
/clear

🔒 **KÊNH**
/lock
/unlock
/slowmode

📊 **SERVER**
/serverinfo
/setup

🚫 **ANTI-SPAM**
Tự động phát hiện spam.

📢 **GỬI LẶP**
/repeat

⏱️ **AUTO GỬI**
/autospam start
/autospam stop

🏓 **KIỂM TRA**
/ping`
        );

      }

      // ==================== MOD CHECK ====================

      const modCommands = [
        "ban",
        "kick",
        "mute",
        "unmute",
        "warn",
        "clear",
        "lock",
        "unlock",
        "slowmode",
        "setup",
        "repeat",
        "autospam"
      ];

      if (
        modCommands.includes(
          interaction.commandName
        )
      ) {

        if (!isMod(interaction)) {

          return interaction.reply({
            content:
              "❌ Bạn cần quyền **Manage Messages**.",
            ephemeral: true
          });

        }

      }

      // ==================== BAN ====================

      if (
        interaction.commandName === "ban"
      ) {

        const user =
          interaction.options.getUser("user");

        const member =
          await interaction.guild.members
            .fetch(user.id);

        const reason =
          interaction.options.getString(
            "reason"
          ) ||
          "Không có lý do";

        await member.ban({
          reason
        });

        await interaction.reply(
          `🔨 Đã ban **${user.tag}**\nLý do: ${reason}`
        );

        return sendLog(
          interaction.guild,
          `🔨 ${interaction.user.tag} ban ${user.tag}\nLý do: ${reason}`
        );

      }

      // ==================== KICK ====================

      if (
        interaction.commandName === "kick"
      ) {

        const user =
          interaction.options.getUser("user");

        const member =
          await interaction.guild.members
            .fetch(user.id);

        const reason =
          interaction.options.getString(
            "reason"
          ) ||
          "Không có lý do";

        await member.kick(reason);

        await interaction.reply(
          `👢 Đã kick **${user.tag}**\nLý do: ${reason}`
        );

        return sendLog(
          interaction.guild,
          `👢 ${interaction.user.tag} kick ${user.tag}\nLý do: ${reason}`
        );

      }

      // ==================== MUTE ====================

      if (
        interaction.commandName === "mute"
      ) {

        const user =
          interaction.options.getUser("user");

        const member =
          await interaction.guild.members
            .fetch(user.id);

        const minutes =
          interaction.options.getInteger(
            "minutes"
          );

        await member.timeout(
          minutes * 60 * 1000,
          "Moderator mute"
        );

        return interaction.reply(
          `🔇 Đã timeout ${user} **${minutes} phút**.`
        );

      }

      // ==================== UNMUTE ====================

      if (
        interaction.commandName === "unmute"
      ) {

        const user =
          interaction.options.getUser("user");

        const member =
          await interaction.guild.members
            .fetch(user.id);

        await member.timeout(
          null,
          "Moderator unmute"
        );

        return interaction.reply(
          `🔊 Đã gỡ timeout cho ${user}.`
        );

      }

      // ==================== WARN ====================

      if (
        interaction.commandName === "warn"
      ) {

        const user =
          interaction.options.getUser("user");

        const reason =
          interaction.options.getString(
            "reason"
          );

        const key =
          `${interaction.guild.id}:${user.id}`;

        data.warns[key] =
          (data.warns[key] || 0) + 1;

        save();

        await interaction.reply(
`⚠️ ${user} bị cảnh cáo.

📌 Lý do: ${reason}
🔢 Tổng warn: **${data.warns[key]}**`
        );

        return sendLog(
          interaction.guild,
          `⚠️ ${interaction.user.tag} warn ${user.tag}\nLý do: ${reason}`
        );

      }

      // ==================== WARNS ====================

      if (
        interaction.commandName === "warns"
      ) {

        const user =
          interaction.options.getUser("user");

        const key =
          `${interaction.guild.id}:${user.id}`;

        return interaction.reply(
          `⚠️ ${user} hiện có **${data.warns[key] || 0} warn**.`
        );

      }

      // ==================== CLEAR ====================

      if (
        interaction.commandName === "clear"
      ) {

        const amount =
          interaction.options.getInteger(
            "amount"
          );

        await interaction.channel.bulkDelete(
          amount,
          true
        );

        return interaction.reply({
          content:
            `🧹 Đã xóa **${amount} tin nhắn**.`,
          ephemeral: true
        });

      }

      // ==================== LOCK ====================

      if (
        interaction.commandName === "lock"
      ) {

        await interaction.channel
          .permissionOverwrites.edit(
            interaction.guild.roles.everyone,
            {
              SendMessages: false
            }
          );

        return interaction.reply(
          "🔒 Đã khóa kênh."
        );

      }

      // ==================== UNLOCK ====================

      if (
        interaction.commandName === "unlock"
      ) {

        await interaction.channel
          .permissionOverwrites.edit(
            interaction.guild.roles.everyone,
            {
              SendMessages: null
            }
          );

        return interaction.reply(
          "🔓 Đã mở khóa kênh."
        );

      }

      // ==================== SLOWMODE ====================

      if (
        interaction.commandName === "slowmode"
      ) {

        const seconds =
          interaction.options.getInteger(
            "seconds"
          );

        await interaction.channel
          .setRateLimitPerUser(seconds);

        return interaction.reply(
          seconds === 0
            ? "⚡ Đã tắt slowmode."
            : `🐢 Slowmode: **${seconds} giây**.`
        );

      }

      // ==================== SERVER INFO ====================

      if (
        interaction.commandName === "serverinfo"
      ) {

        return interaction.reply(
`📊 **${interaction.guild.name}**

👥 Thành viên: **${interaction.guild.memberCount}**
💬 Kênh: **${interaction.guild.channels.cache.size}**
🎭 Role: **${interaction.guild.roles.cache.size}**
🆔 ID: \`${interaction.guild.id}\``
        );

      }

      // ==================== SETUP ====================

      if (
        interaction.commandName === "setup"
      ) {

        if (!isAdmin(interaction)) {

          return interaction.reply({
            content:
              "❌ Chỉ Administrator mới được dùng `/setup`.",
            ephemeral: true
          });

        }

        const config =
          getConfig(
            interaction.guild.id
          );

        const logs =
          interaction.options.getChannel(
            "logs"
          );

        const spamLimit =
          interaction.options.getInteger(
            "spam_limit"
          );

        const timeout =
          interaction.options.getInteger(
            "timeout"
          );

        if (logs)
          config.logChannel = logs.id;

        if (spamLimit)
          config.spamLimit = spamLimit;

        if (timeout)
          config.spamTimeout = timeout;

        save();

        return interaction.reply(
`⚙️ **SETUP HOÀN TẤT**

📋 Log: ${
  logs
    ? logs
    : "Giữ nguyên"
}

🚫 Anti-spam:
**${config.spamLimit} tin / 5 giây**

🔇 Timeout:
**${config.spamTimeout} phút**`
        );

      }

      // ==================== REPEAT ====================

      if (
        interaction.commandName === "repeat"
      ) {

        const text =
          interaction.options.getString(
            "message"
          );

        const amount =
          interaction.options.getInteger(
            "amount"
          );

        await interaction.reply({
          content:
            `📢 Đang gửi ${amount} lần.`,
          ephemeral: true
        });

        for (
          let i = 0;
          i < amount;
          i++
        ) {

          await interaction.channel.send(
            text
          );

        }

        return;

      }

      // ==================== AUTOSPAM ====================

      if (
        interaction.commandName === "autospam"
      ) {

        const subcommand =
          interaction.options.getSubcommand();

        const key =
          `${interaction.guild.id}:${interaction.channel.id}`;

        if (
          subcommand === "stop"
        ) {

          const timer =
            autoSpamJobs.get(key);

          if (!timer) {

            return interaction.reply({
              content:
                "❌ Kênh này không có auto gửi.",
              ephemeral: true
            });

          }

          clearInterval(timer);

          autoSpamJobs.delete(key);

          return interaction.reply(
            "⏹️ Đã dừng auto gửi."
          );

        }

        if (
          autoSpamJobs.has(key)
        ) {

          return interaction.reply({
            content:
              "⚠️ Kênh này đang có auto gửi.",
            ephemeral: true
          });

        }

        const text =
          interaction.options.getString(
            "message"
          );

        const interval =
          interaction.options.getInteger(
            "interval"
          );

        const amount =
          interaction.options.getInteger(
            "amount"
          );

        let sent = 0;

        const timer =
          setInterval(
            async () => {

              if (sent >= amount) {

                clearInterval(timer);

                autoSpamJobs.delete(key);

                return;
              }

              await interaction.channel
                .send(text)
                .catch(() => {});

              sent++;

            },
            interval * 1000
          );

        autoSpamJobs.set(
          key,
          timer
        );

        return interaction.reply({
          content:
            `▶️ Auto gửi đã bật.\n` +
            `📨 ${amount} lần\n` +
            `⏱️ Mỗi ${interval} giây`,
          ephemeral: true
        });

      }

    } catch (error) {

      console.error(error);

      if (
        !interaction.replied
      ) {

        interaction.reply({
          content:
            "❌ Lệnh gặp lỗi. Kiểm tra Railway Logs.",
          ephemeral: true
        });

      }

    }

  }
);

// ==================== ANTI-SPAM ====================

const spamUsers = new Map();

client.on(
  "messageCreate",
  async message => {

    if (message.author.bot)
      return;

    if (!message.guild)
      return;

    const config =
      getConfig(
        message.guild.id
      );

    const key =
      `${message.guild.id}:${message.author.id}`;

    const now =
      Date.now();

    let spam =
      spamUsers.get(key);

    if (!spam) {

      spam = {
        messages: [],
        lastMessage: "",
        repeat: 0
      };

    }

    spam.messages =
      spam.messages.filter(
        time =>
          now - time < 5000
      );

    spam.messages.push(now);

    if (
      message.content ===
      spam.lastMessage
    ) {

      spam.repeat++;

    } else {

      spam.repeat = 1;

    }

    spam.lastMessage =
      message.content;

    spamUsers.set(
      key,
      spam
    );

    const tooFast =
      spam.messages.length >
      config.spamLimit;

    const repeated =
      spam.repeat >= 4;

    if (
      (tooFast || repeated) &&
      !message.member.permissions.has(
        PermissionsBitField.Flags.ManageMessages
      )
    ) {

      await message.delete()
        .catch(() => {});

      spam.messages = [];
      spam.repeat = 0;

      await message.member
        .timeout(
          config.spamTimeout * 60 * 1000,
          "Anti-spam"
        )
        .catch(() => {});

      await sendLog(
        message.guild,
        `🚫 **ANTI-SPAM**

👤 ${message.author.tag}
📍 #${message.channel.name}
🔇 Timeout ${config.spamTimeout} phút`
      );

    }

  }
);

// ==================== LOGIN ====================

client.login(
  process.env.DISCORD_TOKEN
);
