import express from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { getSantoDoDia, getReflexaoEspiritual } from "./src/santos_db";

dotenv.config();

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = 3000;

  // Enable JSON request bodies
  app.use(express.json());

  // API Route - Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // API Route - Tempo Litúrgico e Santo do Dia (Sem uso do Gemini)
  app.get("/api/liturgia", async (req, res) => {
    try {
      const { date } = req.query; // formato YYYY-MM-DD
      let targetDateStr = "";
      if (typeof date === "string" && date) {
        targetDateStr = date;
      } else {
        // Obter data no fuso de Brasília
        const today = new Date();
        const offset = -3; // UTC-3 para Brasília
        const localDate = new Date(today.getTime() + offset * 3600 * 1000);
        targetDateStr = localDate.toISOString().split("T")[0];
      }

      const [yearStr, monthStr, dayStr] = targetDateStr.split("-");
      const yearVal = parseInt(yearStr, 10);
      const monthVal = parseInt(monthStr, 10);
      const dayVal = parseInt(dayStr, 10);

      const months = [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
      ];
      const monthIndex = monthVal - 1;
      const readableDate = `${dayVal} de ${months[monthIndex]} de ${yearVal}`;

      let dataObj: any;
      let sources: Array<{ title: string; url: string }> = [
        { title: "API Liturgia Diária Diária", url: "https://liturgia.up.railway.app/" }
      ];

      try {
        // Buscar da API pública liturgia-diaria-api sem usar IA
        const apiUrl = `https://liturgia.up.railway.app/?dia=${dayVal}&mes=${monthVal}`;
        const response = await fetch(apiUrl);
        if (!response.ok) {
          throw new Error(`API responded with status: ${response.status}`);
        }
        const apiData = await response.json();

        // Deduzir o Tempo Litúrgico com base na comemoração ou data
        let tempoLiturgico = "Tempo Comum";
        const liturgiaText = (apiData.liturgia || "").toLowerCase();
        if (liturgiaText.includes("páscoa") || liturgiaText.includes("pascoal")) {
          tempoLiturgico = "Tempo Pascal";
        } else if (liturgiaText.includes("quaresma") || liturgiaText.includes("cinzas")) {
          tempoLiturgico = "Tempo da Quaresma";
        } else if (liturgiaText.includes("advento")) {
          tempoLiturgico = "Tempo do Advento";
        } else if (liturgiaText.includes("natal")) {
          tempoLiturgico = "Tempo do Natal";
        }

        // Cor litúrgica
        let corLiturgica = apiData.cor || "Verde";
        // Normalizar primeira letra maiúscula
        if (corLiturgica) {
          corLiturgica = corLiturgica.charAt(0).toUpperCase() + corLiturgica.slice(1).toLowerCase();
        }

        // Construir listagem de leituras
        const leituras: string[] = [];
        if (apiData.primeiraleitura?.referencia) {
          leituras.push(`Primeira Leitura: ${apiData.primeiraleitura.referencia}`);
        }
        if (apiData.segundaleitura?.referencia) {
          leituras.push(`Segunda Leitura: ${apiData.segundaleitura.referencia}`);
        }
        if (apiData.salmo?.referencia) {
          leituras.push(`Salmo Responsorial: ${apiData.salmo.referencia}`);
        }
        if (apiData.evangelho?.referencia) {
          leituras.push(`Evangelho: ${apiData.evangelho.referencia}`);
        }

        // Obter informações estáticas polidas do Santo do Dia com base no calendário de 366 dias
        const santoInfo = getSantoDoDia(monthVal, dayVal);

        // Gerar reflexão pastoral contextualizada de alta qualidade
        const celebracao = apiData.liturgia || santoInfo.santo || "Celebração do dia";
        const reflexao = getReflexaoEspiritual(tempoLiturgico, celebracao, targetDateStr);

        dataObj = {
          tempoLiturgico,
          corLiturgica,
          celebracao,
          santoDoDia: santoInfo.biografia,
          santoDoDiaResumo: santoInfo.resumo,
          leituras,
          evangelhoTitulo: apiData.evangelho?.referencia || "Evangelho do Dia",
          evangelhoTexto: apiData.evangelho?.texto || "Proclamação indisponível.",
          reflexao,
          oracao: santoInfo.oracao
        };
      } catch (innerError) {
        console.warn("Falha no fetch da API litúrgica, aplicando fallback:", innerError);
        // Fallback robusto offline
        const santoInfo = getSantoDoDia(monthVal, dayVal);
        let tempoLiturgico = "Tempo Comum";
         if (monthVal === 12 && dayVal >= 17 && dayVal <= 24) {
          tempoLiturgico = "Tempo do Advento";
        } else if (monthVal === 12 && dayVal >= 25) {
          tempoLiturgico = "Tempo do Natal";
        } else if (monthVal === 1 && dayVal <= 6) {
          tempoLiturgico = "Tempo do Natal";
        }
        const celebracao = santoInfo.santo || "Celebração Diária";
        const reflexao = getReflexaoEspiritual(tempoLiturgico, celebracao, targetDateStr);

        dataObj = {
          tempoLiturgico,
          corLiturgica: (tempoLiturgico === "Tempo Comum" ? "Verde" : (tempoLiturgico === "Tempo do Advento" ? "Roxo" : "Branco")),
          celebracao,
          santoDoDia: santoInfo.biografia,
          santoDoDiaResumo: santoInfo.resumo,
          leituras: [
            "Primeira Leitura: Provérbios 3,1-6",
            "Salmo Responsorial: Sl 118",
            "Evangelho: Mateus 11,25-30"
          ],
          evangelhoTitulo: "Mateus 11,25-30",
          evangelhoTexto: "Naquele tempo, Jesus tomou a palavra e disse: 'Eu te louvo, Pai, Senhor do céu e da terra, porque escondeste estas coisas aos sábios e inteligentes, e as revelaste aos pequeninos. Sim, Pai, porque assim foi do vosso agrado. Tudo me foi entregue por meu Pai, e ninguém conhece o Filho senão o Pai, e ninguém conhece o Pai senão o Filho e aquele a quem o Filho o quiser revelar. Vinde a mim, todos vós que estais cansados e fatigados sob o peso dos vossos fardos, e eu vos darei descanso. Tomai sobre vós o meu jugo e aprendei de mim, porque sou manso e humilde de coração, e vós encontrareis descanso para as vossas almas. Pois o meu jugo é suave e o meu fardo é leve'.",
          reflexao,
          oracao: santoInfo.oracao
        };
        sources = [{ title: "Calendário Litúrgico Local (Seguro)", url: "https://aistudio.build" }];
      }

      res.json({
        success: true,
        date: targetDateStr,
        readableDate,
        data: {
          ...dataObj,
          sources
        }
      });
    } catch (error: any) {
      console.error("Erro na busca litúrgica:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Erro interno ao buscar as informações litúrgicas."
      });
    }
  });

  // API Route - Buscar vídeos no YouTube (usado na aba Salmos)
  app.get("/api/youtube-search", async (req, res) => {
    const extractVideosFromContents = (contents: any[]) => {
      const videos: Array<{
        id: string;
        title: string;
        channel: string;
        duration: string;
        views: string;
        thumbnail: string;
        url: string;
      }> = [];
      const seenIds = new Set<string>();

      for (const section of contents) {
        const items = section?.itemSectionRenderer?.contents || [];
        for (const item of items) {
          const v = item?.videoRenderer;
          if (!v || !v.videoId || seenIds.has(v.videoId)) continue;
          seenIds.add(v.videoId);

          const title = v.title?.runs?.map((r: any) => r.text).join("") || "Salmo no YouTube";
          const channel = v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || "YouTube";
          const duration = v.lengthText?.simpleText || "";
          const views = v.shortViewCountText?.simpleText || v.viewCountText?.simpleText || "";
          const thumbnail =
            v.thumbnail?.thumbnails?.[v.thumbnail.thumbnails.length - 1]?.url ||
            `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`;

          videos.push({
            id: v.videoId,
            title,
            channel,
            duration,
            views,
            thumbnail,
            url: `https://www.youtube.com/watch?v=${v.videoId}`
          });

          if (videos.length >= 12) break;
        }
        if (videos.length >= 12) break;
      }

      return videos;
    };

    const fetchWithSafeRedirects = async (startUrl: string, baseHeaders: Record<string, string>, maxRedirects = 4) => {
      let currentUrl = startUrl;
      let cookieJar = baseHeaders["Cookie"] || "";

      for (let hop = 0; hop <= maxRedirects; hop++) {
        const response = await fetch(currentUrl, {
          redirect: "manual",
          signal: AbortSignal.timeout(8000),
          headers: {
            ...baseHeaders,
            ...(cookieJar ? { Cookie: cookieJar } : {})
          }
        });

        const setCookieHeader = response.headers.get("set-cookie");
        if (setCookieHeader) {
          const newCookies = setCookieHeader
            .split(/,(?=\s*[^;]+=)/)
            .map((c) => c.split(";")[0].trim())
            .filter(Boolean);
          if (newCookies.length > 0) {
            cookieJar = cookieJar ? `${cookieJar}; ${newCookies.join("; ")}` : newCookies.join("; ");
          }
        }

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          if (!location) {
            throw new Error(`YouTube redirecionou sem destino (${response.status})`);
          }
          currentUrl = new URL(location, currentUrl).toString();
          continue;
        }

        return response;
      }

      throw new Error("Limite de redirecionamentos atingido ao acessar o YouTube.");
    };

    try {
      const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
      if (!q) {
        return res.status(400).json({
          success: false,
          error: "Digite algo para localizar no YouTube."
        });
      }

      const trimmedQuery = q.slice(0, 200);
      const userAgent =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

      // 1. Tentar primeiro via YouTube Innertube API (evita loops de redirecionamento/consentimento HTML)
      try {
        const innertubeRes = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
          method: "POST",
          redirect: "manual",
          signal: AbortSignal.timeout(8000),
          headers: {
            "Content-Type": "application/json",
            "User-Agent": userAgent,
            "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7"
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: "WEB",
                clientVersion: "2.20241120.01.00",
                hl: "pt",
                gl: "BR"
              }
            },
            query: trimmedQuery
          })
        });

        if (innertubeRes.ok) {
          const data: any = await innertubeRes.json();
          const contents =
            data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
          const videos = extractVideosFromContents(contents);
          if (videos.length > 0) {
            return res.json({ success: true, videos });
          }
        }
      } catch (innertubeError) {
        console.warn("Innertube fallback para HTML:", innertubeError);
      }

      // 2. Fallback via página de resultados com controle manual de redirecionamentos
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmedQuery)}`;
      const response = await fetchWithSafeRedirects(searchUrl, {
        "User-Agent": userAgent,
        "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
        "Cookie": "CONSENT=YES+cb.20210328-17-p0.pt-BR+FX+999; SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg"
      });

      if (!response.ok) {
        throw new Error(`YouTube respondeu com status ${response.status}`);
      }

      const html = await response.text();
      const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
      if (!match) {
        return res.json({ success: true, videos: [] });
      }

      const data = JSON.parse(match[1]);
      const contents =
        data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
      const videos = extractVideosFromContents(contents);

      res.json({ success: true, videos });
    } catch (error: any) {
      console.error("Erro na busca do YouTube:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Não foi possível localizar vídeos no YouTube."
      });
    }
  });

  // Cache em memória para o feed público do Instagram (10 minutos)
  const instagramFeedCache = new Map<
    string,
    {
      expiresAt: number;
      payload: {
        success: true;
        profile: {
          username: string;
          fullName: string;
          postsCount: number;
          followersCount: number;
          profilePicUrl: string;
          profileUrl: string;
        };
        posts: Array<{
          id: string;
          shortcode: string;
          permalink: string;
          imageUrl: string;
          caption: string;
          shortCaption: string;
          isVideo: boolean;
          timestamp: number;
          date: string;
        }>;
      };
    }
  >();

  const isAllowedInstagramMediaUrl = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== "https:") return false;
      const host = parsed.hostname.toLowerCase();
      return (
        host.endsWith(".cdninstagram.com") ||
        host === "cdninstagram.com" ||
        host.endsWith(".fbcdn.net") ||
        host === "fbcdn.net"
      );
    } catch {
      return false;
    }
  };

  // API Route - Buscar últimas publicações públicas do Instagram (@paroquia_nsluz)
  app.get("/api/instagram-feed", async (req, res) => {
    const rawUser =
      typeof req.query.username === "string" && req.query.username.trim()
        ? req.query.username.trim().replace(/^@/, "")
        : "paroquia_nsluz";

    if (!/^[a-zA-Z0-9._]{1,30}$/.test(rawUser)) {
      return res.status(400).json({
        success: false,
        error: "Nome de usuário do Instagram inválido."
      });
    }

    const username = rawUser.toLowerCase();
    const forceRefresh = req.query.refresh === "1";
    const cached = instagramFeedCache.get(username);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      return res.json(cached.payload);
    }

    try {
      const embedUrl = `https://www.instagram.com/${encodeURIComponent(username)}/embed/`;
      const response = await fetch(embedUrl, {
        signal: AbortSignal.timeout(10000),
        headers: {
          "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8"
        }
      });

      if (!response.ok) {
        throw new Error(`Instagram respondeu com status ${response.status}`);
      }

      const html = await response.text();
      const match = html.match(/"contextJSON":"((?:\\.|[^"\\])*)"/);
      if (!match) {
        throw new Error("Não foi possível ler as publicações do perfil.");
      }

      const parsedWrapper = JSON.parse(JSON.parse(`"${match[1]}"`));
      const ctx = parsedWrapper?.context || parsedWrapper;
      if (!ctx || !ctx.username) {
        throw new Error("Perfil do Instagram indisponível.");
      }

      const profilePicRaw = typeof ctx.profile_pic_url === "string" ? ctx.profile_pic_url : "";
      const profile = {
        username: String(ctx.username),
        fullName: String(ctx.full_name || `@${ctx.username}`),
        postsCount: Number(ctx.posts_count || 0),
        followersCount: Number(ctx.followers_count || 0),
        profilePicUrl:
          profilePicRaw && isAllowedInstagramMediaUrl(profilePicRaw)
            ? `/api/instagram-image?url=${encodeURIComponent(profilePicRaw)}`
            : "",
        profileUrl: `https://www.instagram.com/${encodeURIComponent(ctx.username)}/`
      };

      const mediaList: any[] = Array.isArray(ctx.graphql_media) ? ctx.graphql_media : [];
      const posts = mediaList
        .map((entry) => {
          const node = entry?.shortcode_media || entry;
          if (!node || !node.shortcode) return null;

          const resources: any[] = Array.isArray(node.display_resources) ? node.display_resources : [];
          const bestResource =
            resources.length > 0
              ? [...resources].sort((a, b) => (b?.config_width || 0) - (a?.config_width || 0))[0]?.src
              : null;
          const rawImageUrl = String(bestResource || node.display_url || node.thumbnail_src || "");
          if (!rawImageUrl || !isAllowedInstagramMediaUrl(rawImageUrl)) return null;

          const captionText = String(
            node.edge_media_to_caption?.edges?.[0]?.node?.text || ""
          ).trim();
          const firstLine = captionText
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find(Boolean) || "";
          const shortCaption =
            firstLine.length > 110 ? `${firstLine.slice(0, 107).trim()}...` : firstLine;

          const ts = Number(node.taken_at_timestamp || 0);
          let dateStr = "";
          if (ts > 0) {
            const d = new Date(ts * 1000);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            dateStr = `${y}-${m}-${day}`;
          }

          return {
            id: `ig_${String(node.id || node.shortcode)}`,
            shortcode: String(node.shortcode),
            permalink: `https://www.instagram.com/p/${encodeURIComponent(node.shortcode)}/`,
            imageUrl: `/api/instagram-image?url=${encodeURIComponent(rawImageUrl)}`,
            caption: captionText,
            shortCaption,
            isVideo: Boolean(node.is_video),
            timestamp: ts,
            date: dateStr
          };
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);

      const payload = {
        success: true as const,
        profile,
        posts
      };

      instagramFeedCache.set(username, {
        expiresAt: Date.now() + 10 * 60 * 1000,
        payload
      });

      return res.json(payload);
    } catch (error: any) {
      console.error("Erro ao buscar feed do Instagram:", error);
      if (cached) {
        return res.json(cached.payload);
      }
      return res.status(502).json({
        success: false,
        error: error?.message || "Não foi possível carregar as imagens do Instagram."
      });
    }
  });

  // API Route - Proxy seguro apenas para imagens do CDN oficial do Instagram
  app.get("/api/instagram-image", async (req, res) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    if (!rawUrl || !isAllowedInstagramMediaUrl(rawUrl)) {
      return res.status(400).send("URL de imagem inválida.");
    }

    try {
      const upstream = await fetch(rawUrl, {
        redirect: "manual",
        signal: AbortSignal.timeout(10000),
        headers: {
          "Referer": "https://www.instagram.com/"
        }
      });

      if (!upstream.ok) {
        return res.status(upstream.status).send("Imagem indisponível.");
      }

      const contentType = upstream.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) {
        return res.status(415).send("Conteúdo não é imagem.");
      }

      const contentLength = Number(upstream.headers.get("content-length") || 0);
      if (contentLength > 8 * 1024 * 1024) {
        return res.status(413).send("Imagem excede o limite permitido.");
      }

      const arrayBuffer = await upstream.arrayBuffer();
      if (arrayBuffer.byteLength > 8 * 1024 * 1024) {
        return res.status(413).send("Imagem excede o limite permitido.");
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=1800");
      return res.send(Buffer.from(arrayBuffer));
    } catch (error) {
      console.error("Erro no proxy de imagem do Instagram:", error);
      return res.status(502).send("Falha ao carregar imagem.");
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const isHmrDisabled = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : { server: httpServer },
      },
      appType: "spa",
    });
    if (isHmrDisabled) {
      app.get("/@vite/client", async (req, res, next) => {
        try {
          const result = await vite.transformRequest("/@vite/client");
          if (!result) return next();
          const code = result.code
            .replace(
              "transport.connect(createHMRHandler(handleMessage));",
              "// HMR disabled: skipped WebSocket connection"
            )
            .replace(
              'throw new Error("send was called before connect");',
              "return;"
            )
            .replace(
              'throw new Error("invoke was called before connect");',
              "return;"
            );
          res.type("application/javascript").send(code);
        } catch (err) {
          next(err);
        }
      });
      app.get("/@vite-plugin-pwa/pwa-entry-point-loaded", (_req, res) => {
        res
          .type("application/javascript")
          .send("export default function registerDevSW() {}\n");
      });
    }
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.all("/api/*", (_req, res) => {
      res.status(404).json({ success: false, error: "Endpoint não encontrado." });
    });
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
