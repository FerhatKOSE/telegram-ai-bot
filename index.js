require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const http = require("http"); // Render sunucusu için eklendi

const botToken = process.env.BOT_TOKEN;
const apiKey = process.env.GEMINI_API_KEY;

if (!botToken || !apiKey) {
    console.error("HATA: .env dosyasındaki BOT_TOKEN veya GEMINI_API_KEY eksik!");
    process.exit(1);
}

// [RENDER İÇİN KRİTİK AYAR]: Render'ın "Port bulunamadı" hatası vermemesi için minik HTTP sunucusu
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Bot aktif ve 7/24 calisiyor!");
}).listen(PORT, () => {
    console.log(`Render HTTP dinleyicisi ${PORT} portunda aktif.`);
});

const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" }); 

const bot = new TelegramBot(botToken, { polling: true });
console.log("Cebinden 5 Kuruş Çıkmayan Yapay Zeka Botun Hazır! 🚀");

bot.onText(/\/start/, (msg) => {
    bot.sendMessage(
        msg.chat.id,
        "Merhaba 👋\nBen tamamen ÜCRETSİZ Yapay Zeka Asistanınızım! 🤖\n\nBana istediğin yazılım sorusunu sorabilir, kod yazdırabilir veya hatalarını düzelttirebilirsin. Dinliyorum!"
    );
});

bot.on("message", async (msg) => {
    if (!msg.text || msg.text.startsWith("/")) return;

    const chatId = msg.chat.id;

    try {
        bot.sendChatAction(chatId, "typing");

        const prompt = `Sen bir yazılım uzmanı ve yardımsever bir yapay zeka asistanısın. Kod bloklarını her zaman temiz, okunaklı ve markdown formatında (örn: \`\`\`javascript ... \`\`\`) paylaş. Kullanıcının sorusu: ${msg.text}`;
        
        const result = await model.generateContent(prompt);
        const aiReply = result.response.text();

        try {
            await bot.sendMessage(chatId, aiReply, { parse_mode: "Markdown" });
        } catch (markdownError) {
            console.log("Telegram Markdown hatası algılandı, mesaj düz metin olarak gönderiliyor...");
            await bot.sendMessage(chatId, aiReply);
        }

    } catch (error) {
        console.error("Gemini Hatası:", error);
        bot.sendMessage(chatId, "🤖 Üzgünüm, şu an yanıt verirken ufak bir teknik aksaklık yaşadım. Lütfen tekrar dener misin?");
    }
});