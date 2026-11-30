import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { defineConfig, type Plugin } from 'vite';

type LanAddress = {
  interfaceName: string;
  address: string;
  isWifi: boolean;
};

function getWifiInterfaceName(): string | undefined {
  if (process.platform !== 'darwin') return undefined;

  try {
    const output = execFileSync('networksetup', ['-listallhardwareports'], {
      encoding: 'utf8',
    });
    return output.match(/Hardware Port:\s*Wi-Fi\s*\nDevice:\s*(\S+)/i)?.[1];
  } catch {
    return undefined;
  }
}

function getLanAddresses(): LanAddress[] {
  const wifiInterface = getWifiInterfaceName();
  const seen = new Set<string>();

  return Object.entries(networkInterfaces())
    .flatMap(([interfaceName, entries]) =>
      (entries ?? [])
        .filter((entry) => entry.family === 'IPv4' && !entry.internal)
        .map((entry) => ({
          interfaceName,
          address: entry.address,
          isWifi: interfaceName === wifiInterface,
        })),
    )
    .filter((entry) => {
      if (entry.address.startsWith('169.254.') || seen.has(entry.address)) {
        return false;
      }
      seen.add(entry.address);
      return true;
    })
    .sort(
      (a, b) =>
        Number(b.isWifi) - Number(a.isWifi) ||
        a.interfaceName.localeCompare(b.interfaceName),
    );
}

/**
 * 只在 Vite 监听 0.0.0.0 时打印手机访问提示。
 * `npm run dev` 仍是 localhost，不会触发。
 */
function lanAccessBanner(): Plugin {
  return {
    name: 'steamfactory-lan-access-banner',
    configureServer(server) {
      const host = server.config.server.host;
      const isLanMode =
        host === true || host === '0.0.0.0' || host === '::';

      if (!isLanMode) return;

      server.httpServer?.once('listening', () => {
        const port = server.config.server.port ?? 5173;
        const addresses = getLanAddresses();
        const primary = addresses[0];
        const lines = [
          '',
          '  SteamFactory 局域网访问已开启',
          '  ----------------------------------------',
        ];

        if (primary) {
          lines.push(
            `  电脑 IPv4：${primary.address}（${primary.interfaceName}${primary.isWifi ? ' / Wi-Fi' : ''}）`,
          );
          lines.push(`  手机访问：http://${primary.address}:${port}/`);
        } else {
          lines.push('  未检测到可用的局域网 IPv4 地址。');
          lines.push('  请确认电脑已连接 Wi-Fi 或局域网。');
        }

        const others = addresses.filter(
          (entry) => entry.address !== primary?.address,
        );
        if (others.length > 0) {
          lines.push('  其他可用地址：');
          for (const entry of others) {
            lines.push(
              `    http://${entry.address}:${port}/（${entry.interfaceName}）`,
            );
          }
        }

        lines.push('  手机与电脑需连接同一 Wi-Fi；手机不要使用 localhost。');
        lines.push('  ----------------------------------------');
        server.config.logger.info(lines.join('\n'));
      });
    },
  };
}

// 使用相对 base，构建产物 dist/index.html 可直接静态打开或部署到任意子路径。
export default defineConfig({
  base: './',
  plugins: [lanAccessBanner()],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: false,
    open: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Three.js 本体约 600 kB（gzip 后约 155 kB），单独提示意义不大
    chunkSizeWarningLimit: 700,
  },
});
