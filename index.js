const { 
  Client, 
  GatewayIntentBits, 
  PermissionFlagsBits, 
  ChannelType, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle 
} = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const PREFIX = '!';

client.once('ready', () => {
  console.log(`🤖 Bot encendido con éxito como ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // COMANDO !say
  if (command === 'say') {
    if (!args.length) return message.reply('❌ Debes escribir un mensaje para repetir.');
    message.delete().catch(() => {});
    return message.channel.send(args.join(' '));
  }

  // COMANDO !kick
  if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) return message.reply('❌ No tienes permisos.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('❌ Menciona a un usuario.');
    if (!member.kickable) return message.reply('❌ No puedo expulsar a este usuario.');

    const reason = args.slice(1).join(' ') || 'Sin razón especificada';
    await member.kick(reason);
    return message.channel.send(`✅ **${member.user.tag}** fue expulsado. Razón: *${reason}*`);
  }

  // COMANDO !ban
  if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) return message.reply('❌ No tienes permisos.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('❌ Menciona a un usuario.');
    if (!member.bannable) return message.reply('❌ No puedo banear a este usuario.');

    const reason = args.slice(1).join(' ') || 'Sin razón especificada';
    await member.ban({ reason });
    return message.channel.send(`⛔ **${member.user.tag}** fue baneado. Razón: *${reason}*`);
  }

  // COMANDO !mute
  if (command === 'mute') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) return message.reply('❌ No tienes permisos.');
    const member = message.mentions.members.first();
    const duration = parseInt(args[1]);

    if (!member || isNaN(duration) || duration <= 0) return message.reply('❌ Uso: `!mute @usuario <minutos>`');

    const ms = duration * 60 * 1000;
    await member.timeout(ms, 'Silenciado por moderación');
    return message.channel.send(`🔇 **${member.user.tag}** fue silenciado por ${duration} minuto(s).`);
  }

  // COMANDO !unmute
  if (command === 'unmute') {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) return message.reply('❌ No tienes permisos.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('❌ Menciona a un usuario.');

    await member.timeout(null);
    return message.channel.send(`🔊 Se le quitó el silencio a **${member.user.tag}**.`);
  }

  // COMANDO !setup-tickets
  if (command === 'setup-tickets') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) return message.reply('❌ Necesitas ser Admin.');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('create_ticket')
        .setLabel('📩 Abrir Ticket')
        .setStyle(ButtonStyle.Primary)
    );

    await message.channel.send({
      content: '👥 **Soporte de la Comunidad**\nHaz clic abajo para abrir un ticket privado con el staff.',
      components: [row]
    });
  }
});

// SISTEMA DE TICKETS
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;

  if (interaction.customId === 'create_ticket') {
    const channelName = `ticket-${interaction.user.username}`;
    const existingChannel = interaction.guild.channels.cache.find(c => c.name === channelName.toLowerCase());
    if (existingChannel) return interaction.reply({ content: `❌ Ya tienes un ticket en ${existingChannel}`, ephemeral: true });

    const ticketChannel = await interaction.guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      permissionOverwrites: [
        { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }
      ]
    });

    const closeRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('close_ticket')
        .setLabel('🔒 Cerrar Ticket')
        .setStyle(ButtonStyle.Danger)
    );

    await ticketChannel.send({
      content: `Hola ${interaction.user}, describe tu consulta. Un moderador te atenderá.`,
      components: [closeRow]
    });

    return interaction.reply({ content: `✅ Ticket creado: ${ticketChannel}`, ephemeral: true });
  }

  if (interaction.customId === 'close_ticket') {
    await interaction.reply('🔒 Este ticket se cerrará en 5 segundos...');
    setTimeout(() => {
      interaction.channel.delete().catch(() => {});
    }, 5000);
  }
});

client.login(process.env.DISCORD_TOKEN);
