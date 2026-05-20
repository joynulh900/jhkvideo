export interface ParsedVideo {
  isValid: boolean;
  type: 'youtube' | 'vimeo' | 'direct' | 'unknown';
  embedUrl: string;
  thumbnailUrl: string;
}

export function parseVideoUrl(url: string): ParsedVideo {
  const trimmed = url.trim();
  
  // YouTube Regex for standard, share links, embeds, shorts etc
  const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const ytMatch = trimmed.match(ytRegex);
  
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    return {
      isValid: true,
      type: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
    };
  }

  // Vimeo Regex
  const vimeoRegex = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/i;
  const vimeoMatch = trimmed.match(vimeoRegex);
  
  if (vimeoMatch && vimeoMatch[1]) {
    const videoId = vimeoMatch[1];
    return {
      isValid: true,
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${videoId}?autoplay=1`,
      thumbnailUrl: `https://vumbnail.com/${videoId}.jpg`, // public vimeo thumbnail utility or placeholder
    };
  }

  // Checking direct streams / generic web links
  const isDirect = /\.(mp4|webm|ogg|mov|mkv)($|\?)/i.test(trimmed) || trimmed.startsWith('http');
  
  if (isDirect) {
    return {
      isValid: true,
      type: 'direct',
      embedUrl: trimmed,
      thumbnailUrl: '', // generated via dynamic Canvas or fallback
    };
  }

  return {
    isValid: false,
    type: 'unknown',
    embedUrl: '',
    thumbnailUrl: '',
  };
}
