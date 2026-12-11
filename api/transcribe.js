
export default async function handler(req, res) {

    if (req.method !== "POST") {
        return res.status(405).json({
            error: "Method not allowed"
        });
    }

    try {

        const { audio, mimeType } = req.body || {};

        if (!audio) {
            return res.status(400).json({
                error: "No audio received"
            });
        }

        if (typeof audio !== "string" ||
            audio.length > 5_000_000) {
            return res.status(413).json({
                error: "Audio is too large. Record a shorter clip."
            });
        }

        // Convert base64 into audio file
        const buffer = Buffer.from(audio, "base64");

        const type = mimeType || "audio/webm";

        const extension = type.includes("mp4") ? "mp4" : "webm";

        const formData = new FormData();

        formData.append(
            "file",
            new Blob([buffer], { type }),
            `recording.${extension}`
        );

        // Multilingual Whisper model
        formData.append("model", "whisper-large-v3");

        formData.append("response_format", "verbose_json");

        // Do not specify language.
        // AI will detect it automatically.

        const groqResponse = await fetch(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            {
                method: "POST",

                headers: {
                    Authorization: `Bearer ${process.env.GROQ_API_KEY}`
                },

                body: formData
            }
        );

        const result = await groqResponse.json();

        if (!groqResponse.ok) {
            return res.status(groqResponse.status).json({
                error: result.error?.message || "AI transcription failed"
            });
        }

        return res.status(200).json({
            language: result.language || "Unknown",
            text: result.text || ""
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            error: "Server error. Please try again."
        });

    }

}

// Allow audio requests within the normal Vercel payload limit.
export const config = {
    api: {
        bodyParser: {
            sizeLimit: "4mb"
        }
    }
};
