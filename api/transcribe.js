
export default async function handler(req, res) {

    if (req.method !== "POST") {
        return res.status(405).json({
            error: "Method not allowed"
        });
    }

    try {

        const { audio, mimeType } = req.body || {};

        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                error: "Groq API key is missing."
            });
        }

        if (!audio) {
            return res.status(400).json({
                error: "No audio received."
            });
        }

        if (typeof audio !== "string" || audio.length > 5_000_000) {
            return res.status(413).json({
                error: "Audio is too large. Record a shorter clip."
            });
        }

        // Clean MIME type
        const cleanMime = (mimeType || "")
            .split(";")[0]
            .trim()
            .toLowerCase();

        // Supported audio formats
        const extensions = {
            "audio/webm": "webm",
            "audio/mp4": "mp4",
            "audio/ogg": "ogg",
            "audio/wav": "wav",
            "audio/mpeg": "mp3",
            "audio/mp3": "mp3",
            "audio/x-m4a": "m4a"
        };

        const extension = extensions[cleanMime];

        if (!extension) {
            return res.status(400).json({
                error: "Unsupported audio format: " + cleanMime
            });
        }

        // Decode audio
        const buffer = Buffer.from(audio, "base64");

        if (buffer.length === 0) {
    return res.status(400).json({
        error: "No audio data received."
    });
}console.log("Received audio bytes:", buffer.length);
console.log("Audio MIME type:", cleanMime);

        console.log("Audio format:", cleanMime);
        console.log("Audio size:", buffer.length);

        // Create proper audio file
        const audioFile = new Blob(
            [buffer],
            { type: cleanMime }
        );

        const formData = new FormData();

        formData.append(
            "file",
            audioFile,
            `recording.${extension}`
        );

        formData.append(
            "model",
            "whisper-large-v3"
        );

        formData.append(
            "response_format",
            "verbose_json"
        );

        // Automatic language detection
        // Do not pass the language parameter.

        const response = await fetch(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            {
                method: "POST",

                headers: {
                    Authorization: `Bearer ${apiKey.trim()}`
                },

                body: formData
            }
        );

        const result = await response.json();

        if (!response.ok) {

            console.error("Groq error:", result);

            return res.status(response.status).json({
                error: result.error?.message ||
                    "Groq could not process this audio."
            });
        }

        return res.status(200).json({
            language: result.language || "Unknown",
            text: result.text || ""
        });

    } catch (error) {

        console.error("Server error:", error);

        return res.status(500).json({
            error: error.message || "Internal server error."
        });
    }
}

export const config = {
    api: {
        bodyParser: {
            sizeLimit: "4mb"
        }
    }
};
