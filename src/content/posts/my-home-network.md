---
title: 我的家庭网络配置
description: 将光猫改为桥接模式，由主路由 Xiaomi BE6500 Pro 负责拨号上网。本文记录获取光猫与路由器管理权限、桥接后跨网段访问光猫以及在主路由部署透明代理的实践。
published: 2026-11-23T00:00:00+08:00
updated: 2026-12-09T13:25:00+08:00
tags: [Network]
draft: false
---

我家的网络环境是湖北移动千兆宽带[^pon][^fttr]、诺基亚贝尔 XG-040G-MF 光猫[^onu]和 Xiaomi 路由器 BE6500 Pro。整体方案是将光猫改为桥接模式，用光猫的 2.5G 网口连接主路由，由主路由负责拨号上网，再与一台子路由通过有线 Mesh 组网覆盖全屋信号。

## 为什么要改桥接

1. **减轻光猫负荷**

   运营商自带的光猫硬件配置通常较弱。改为桥接模式后，光猫只负责光电信号转换，PPPoE 拨号、NAT、DHCP 和路由转发都交给性能更强的主路由，既能减轻光猫负担，也能充分发挥路由器的性能。

2. **避免双重 NAT**

   如果光猫和路由器都工作在路由模式下，两者都会对流量做 NAT，形成双重 NAT。这不仅让家庭网络结构更复杂，也会增加端口映射和远程访问的配置难度。

## 光猫改桥接

:::danger
动手前，先确认光猫的 OLT[^olt] 认证方式。湖北移动宽带采用 SN 认证，重置前无需备份数据；若所在地区使用逻辑 ID 或 Password 认证，请先登录光猫后台记下对应信息。
:::

光猫改桥接需要超级管理员密码（简称「超密」）。可以直接向宽带运维索要，也可以按下面两种光猫的方法自行获取。

### 获取中国移动 HX5-9s 管理权限

1. 用普通用户登录光猫后台，在浏览器访问以下地址开启 Telnet，并设置登录账号和密码：

   http://192.168.1.1/usr=CMCCAdmin&psw=aDm8H%25MdA&cmd=1&telnet.gch

2. 通过 Telnet 连接光猫，用户名 `CMCCAdmin`，密码 `aDm8H%MdA`：

   ```sh
   telnet 192.168.1.1
   ```

3. 查看管理后台账号和密码：

   ```sh
   sidbg 1 DB p DevAuthInfo
   ```

4. 修改 `CMCCAdmin` 的登录密码：

   ```sh
   sidbg 1 DB set DevAuthInfo 0 Pass aDm8H%MdA
   ```

5. 保存修改：

   ```sh
   sidbg 1 DB save
   ```

:::details[sidbg 常用命令参考]

```sh
# 查看帮助
sidbg 1 DB --help

# 解密配置文件
sidbg 1 DB decry /userconfig/cfg/db_user_cfg.xml
```

:::

### 获取诺基亚贝尔 XG-040G-MF 管理权限

1. 拔掉光纤，长按光猫的 Reset 键重置。

2. 光猫重启后，用默认超密登录管理后台：用户名 `CMCCAdmin`，密码 `aDm8H%MdA`。

3. 在浏览器访问 `http://192.168.1.1/system.cgi?telnet` 开启 Telnet。

4. 在管理后台分别进入 `应用 - 家庭存储 - FTP` 和 `应用 - 家庭存储 - SAMBA 共享`，勾选启用并保存。

5. 执行 `telnet 192.168.1.1` 登录光猫，用户名和密码同光猫背面的**普通用户**。

6. 执行 `su user_ftp` 切换到 `user_ftp` 用户（密码同**普通用户**），切换后即可获得提权环境。

7. 执行 `su` 切换到 `root` 用户，输入 `passwd` 可自定义新的 `root` 密码。

8. 获取 `root` 权限后即可插回光纤正常使用。如果运营商尚未下发新密码，仍可用默认超密登录管理后台。

9. 如果后续超密被运营商远程修改，可以再次通过 Telnet 登录 `root` 或 `user_ftp` 用户，执行以下命令改回：

   ```sh
   cfgcli -s InternetGatewayDevice.DeviceInfo.X_CT-COM_TeleComAccount.Password aDm8H%MdA
   ```

:::details[cfgcli 常用命令参考]

```sh
# 查看帮助
cfgcli -help

# 导出配置文件
cfgcli -a > /tmp/config.xml
```

:::

### 配置桥接与拨号

完成上述步骤后，用超级管理员账号（用户名 `CMCCAdmin`，密码 `aDm8H%MdA`）登录光猫后台。进入 `网络 - 宽带设置 - Internet 连接`，将连接方式从**路由**改为**桥接**，并记下这条连接绑定的 LAN 口。

接着用网线连接该 LAN 口与主路由的 WAN 口，进入主路由管理后台，选择路由模式并配置 PPPoE 拨号，即可正常上网。

## 主路由开启 SSH

配置跨网段访问光猫和部署透明代理，都需要通过 SSH 以 `root` 身份登录主路由操作。

:::info
其他型号（如 AX3000 系列）可以先尝试使用 [xmir-patcher](https://github.com/openwrt-xiaomi/xmir-patcher) 直接开启 SSH。
:::

### 准备固件与工具

下载以下固件和工具：

- [Xiaomi 路由器 BE6500 Pro 1.0.46 版本固件](https://cdn.cnbj1.fds.api.mi-img.com/xiaoqiang/rom/rd08/miwifi_rd08_firmware_076b5_1.0.46.bin)

  > SHA256：`86589b17152873de440ccc78a40422c0bcec2207bdcd4495a5c5102cac7eb970`

  :::code-group

  ```cmd [Windows]
  certutil -hashfile miwifi_rd08_firmware_076b5_1.0.46.bin sha256
  ```

  ```sh [macOS / Linux]
  sha256sum miwifi_rd08_firmware_076b5_1.0.46.bin
  ```

  :::

- [小米路由器修复工具](https://www1.miwifi.com/miwifi_download.html)

检查主路由当前的系统版本：

- **低于 1.0.46**：直接在管理后台上传固件手动升级。
- **高于 1.0.46**：使用小米路由器修复工具降级。

### 开启临时 SSH

安装 1.0.46 版本后，登录路由器管理后台，从浏览器地址栏复制 `STOK`，并记下页面显示的路由器 SN 码。

将下列命令中的 `<STOK>` 替换为实际值，在终端逐行执行：

```sh
# 开启 SSH
curl -X POST http://192.168.31.1/cgi-bin/luci/;stok=<STOK>/api/misystem/arn_switch -d "open=1&model=1&level=%0Anvram%20set%20ssh_en%3D1%0A"

# 写入闪存
curl -X POST http://192.168.31.1/cgi-bin/luci/;stok=<STOK>/api/misystem/arn_switch -d "open=1&model=1&level=%0Anvram%20commit%0A"

# 修改 SSH 服务启动脚本，允许 root 登录
curl -X POST http://192.168.31.1/cgi-bin/luci/;stok=<STOK>/api/misystem/arn_switch -d "open=1&model=1&level=%0Ased%20-i%20's%2Fchannel%3D.*%2Fchannel%3D%22debug%22%2Fg'%20%2Fetc%2Finit.d%2Fdropbear%0A"

# 启动 SSH 服务
curl -X POST http://192.168.31.1/cgi-bin/luci/;stok=<STOK>/api/misystem/arn_switch -d "open=1&model=1&level=%0A%2Fetc%2Finit.d%2Fdropbear%20start%0A"
```

执行完成后，即可通过 `ssh root@192.168.31.1` 登录。默认密码可通过 SN 码在 [小米 SSH 密码计算器](https://miwifi.dev/ssh) 中计算获得。

### 软固化 SSH

通过 SSH 连接路由器，按需修改 `root` 密码：

```sh
passwd root
```

路由器重启后会恢复 `/etc/init.d/dropbear`，因此需要联网安装自启动脚本，在每次开机时重新开启 SSH：

```sh
# 创建目录
mkdir /data/auto_ssh && cd /data/auto_ssh

# 下载脚本
curl -O https://cdn.jsdelivr.net/gh/lemoeo/AX6S@main/auto_ssh.sh

# 允许脚本执行
chmod +x auto_ssh.sh

# 解锁 SSH 并添加开机自启动
./auto_ssh.sh install
```

### 永久固化与恢复系统

1. 向 `crash` 分区写入解锁标记并重启，临时解除 `bdata` 分区的写保护：

   ```sh
   zz=$(dd if=/dev/zero bs=1 count=2 2>/dev/null) ; printf '\xA5\x5A%c%c' $zz $zz | mtd write - crash
   reboot
   ```

2. 路由器重启后重新连接 SSH，将 SSH 与 Telnet 开关写入 `nvram` 和 `bdata` 分区并重启：

   ```sh
   nvram set ssh_en=1
   nvram set telnet_en=1
   nvram set uart_en=1
   nvram set boot_wait=on
   nvram commit
   bdata set ssh_en=1
   bdata set telnet_en=1
   bdata set uart_en=1
   bdata set boot_wait=on
   bdata commit
   reboot
   ```

3. 擦除 `crash` 分区恢复正常引导并重启（写入 `bdata` 后务必清空，避免影响后续系统运行与升级）：

   ```sh
   mtd erase crash
   reboot
   ```

4. 升级恢复系统版本：完成后即可在管理后台升级恢复新版系统。升级后 SSH 会暂时失效，此时可用 Telnet 登录（用户名 `root`，密码为前面自定义的密码；若恢复过出厂设置，则使用 SN 码算出的默认密码），再执行一次上面的软固化步骤即可恢复 SSH。

## 桥接后访问光猫

光猫改为桥接模式后，连在主路由下的设备无法直接访问光猫后台。用网线直连光猫虽然可行，但电脑会断网；最方便的做法是在主路由上配置跨网段访问。

1. **添加光猫网段接口**

   在主路由的 `/etc/config/network` 文件末尾追加以下配置。其中 `cat` 是自定义接口名，`eth1.4` 是这台 BE6500 Pro 连接光猫的 WAN 接口，请按实际接口名修改：

   ```text [/etc/config/network]
   config interface 'cat'
       option proto 'static'
       option ipaddr '192.168.1.2'
       option netmask '255.255.255.0'
       option ifname 'eth1.4'
   ```

   `192.168.1.2` 是分给主路由的地址，`255.255.255.0` 是子网掩码。这样主路由就知道，去往 `192.168.1.1` 的数据包该从接光猫的网口发出。

2. **重新加载网络配置**

   保存后执行以下命令使接口配置生效：

   ```sh
   /etc/init.d/network reload
   ```

3. **放行转发并配置 NAT 伪装（重启后需重新应用）**

   ```sh
   iptables -I forwarding_rule -d 192.168.1.1 -j ACCEPT
   iptables -t nat -I postrouting_rule -d 192.168.1.1 -j MASQUERADE
   ```

   - **第一条管去程**：`-I` 将规则插到 `forwarding_rule` 链最前面，`-d 192.168.1.1` 匹配发往光猫的流量，`ACCEPT` 允许跨网段转发。
   - **第二条管回程**：数据包从主路由发给光猫前，`MASQUERADE` 会把源地址改写为主路由出接口的地址 `192.168.1.2`。这样光猫只需把响应发回同网段的主路由，再由主路由转交回发起访问的电脑，无需在光猫侧额外配置静态路由。

全部配置完成后，电脑保持连接主路由，在浏览器打开 `http://192.168.1.1`。能正常看到光猫登录页，就说明链路已经打通。

## 主路由部署透明代理

Xiaomi BE6500 Pro（高通四核、1 GB 内存）的性能足以运行透明代理。我采用 **[ShellCrash](https://github.com/juewuy/ShellCrash) + [Mihomo](https://github.com/metacubex/mihomo)** 方案，服务安装在 `/data/other_vol/ShellCrash` 目录下。

### ShellCrash 配置参考

:::details

```sh [./configs/ShellCrash.cfg]
systype=mi_snapshot
cpucore=arm64
my_alias=crash
crashcore=meta
firewall_mod=iptables
firewall_area=1
redir_mod=Mix
cn_ip_route=ON
cn_ipv6_route=ON
ipv6_support=ON
ipv6_redir=ON
sniffer=ON
dns_mod=mix
ipv6_dns=ON
dns_resolver='223.5.5.5, 119.29.29.29, 2400:3200::1'
dns_nameserver='https://223.5.5.5/dns-query, https://1.12.12.12/dns-query'
dns_fallback='https://cloudflare-dns.com/dns-query, https://dns.google/dns-query'
external_ui_url=https://github.com/Zephyruso/zashboard/releases/latest/download/dist-cdn-fonts.zip
hostdir=':9999/ui'
```

:::

### Mihomo 内核配置参考

:::details

```yaml [./yamls/config.yaml]
proxy-providers:
  provider:
    url: 'https://provider.com/'
    path: ./providers/provider.yaml
    type: http
    interval: 86400
    filter: '(?i)(专线|IEPL)'
    health-check:
      enable: true
      url: 'https://www.gstatic.com/generate_204'
      interval: 300

proxy-groups:
  - name: 🚀 节点选择
    type: select
    proxies:
      - 🇸🇬 新加坡节点
      - 🇺🇸 美国节点
      - ♻️ 自动选择
      - 👉 手动选择
      - 🎯 全球直连
  - name: 🤖 AI 平台
    type: select
    proxies:
      - 🚀 节点选择
      - 🇸🇬 新加坡节点
      - 🇺🇸 美国节点
    default-selected: 🇺🇸 美国节点
  - name: 🐟 漏网之鱼
    type: select
    proxies:
      - 🎯 全球直连
      - 🚀 节点选择
      - 🇸🇬 新加坡节点
      - 🇺🇸 美国节点
  - name: 🎯 全球直连
    type: select
    proxies:
      - DIRECT
    hidden: true
  - name: 🚫 全球拦截
    type: select
    proxies:
      - REJECT
    hidden: true
  - name: 👉 手动选择
    type: select
    include-all: true
  - name: ♻️ 自动选择
    type: url-test
    lazy: true
    tolerance: 100
    include-all: true
  - name: 🇸🇬 新加坡节点
    type: url-test
    lazy: true
    tolerance: 100
    include-all: true
    filter: '(?i)(🇸🇬|新加坡|sg)'
  - name: 🇺🇸 美国节点
    type: url-test
    lazy: true
    tolerance: 100
    include-all: true
    filter: '(?i)(🇺🇸|美国|us)'

rule-providers:
  ai:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ai-!cn.mrs'
    path: ./ruleset/ai.mrs
    type: http
    interval: 86400
    behavior: domain
    format: mrs
  google:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/google.mrs'
    path: ./ruleset/google.mrs
    type: http
    interval: 86400
    behavior: domain
    format: mrs
  github:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/github.mrs'
    path: ./ruleset/github.mrs
    type: http
    interval: 86400
    behavior: domain
    format: mrs
  telegram:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/telegram.mrs'
    path: ./ruleset/telegram.mrs
    type: http
    interval: 86400
    behavior: domain
    format: mrs
  telegram_ip:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geoip/telegram.mrs'
    path: ./ruleset/telegram_ip.mrs
    type: http
    interval: 86400
    behavior: ipcidr
    format: mrs
  gfw:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/gfw.mrs'
    path: ./ruleset/gfw.mrs
    type: http
    interval: 86400
    behavior: domain
    format: mrs
  private:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/private.mrs'
    path: ./ruleset/private.mrs
    type: http
    interval: 86400
    behavior: domain
    format: mrs
  private_ip:
    url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geoip/private.mrs'
    path: ./ruleset/private_ip.mrs
    type: http
    interval: 86400
    behavior: ipcidr
    format: mrs

rules:
  - DOMAIN-SUFFIX,cloudflare-dns.com,🚀 节点选择
  - RULE-SET,private,🎯 全球直连
  - RULE-SET,private_ip,🎯 全球直连,no-resolve
  - RULE-SET,ai,🤖 AI 平台
  - RULE-SET,google,🤖 AI 平台
  - RULE-SET,github,🚀 节点选择
  - RULE-SET,telegram,🚀 节点选择
  - RULE-SET,telegram_ip,🚀 节点选择,no-resolve
  - RULE-SET,gfw,🚀 节点选择
  - RULE-SET,cn,🎯 全球直连
  - MATCH,🐟 漏网之鱼
```

:::

[^onu]: **ONU（Optical Network Unit，光网络单元）**：家里的光猫就是一种 ONU。它一头接运营商的光纤，另一头通过网口接路由器，在光信号和电信号之间做双向转换。

[^olt]: **OLT（Optical Line Terminal，光线路终端）**：放在运营商机房，是光猫的上级设备。一台 OLT 可以通过分光器连接多台 ONU，负责它们的接入和带宽分配。

[^pon]: **PON（Passive Optical Network，无源光网络）**：连接 OLT 和 ONU 的光纤接入网络。「无源」指中间的分光器等器件不用供电，两端的 OLT 和 ONU 仍然需要供电。

[^fttr]: **FTTR（Fiber to the Room，光纤到房间）**：光纤入户通常叫 FTTH（Fiber to the Home）。FTTR 再往里走一步，把光纤从户内主设备铺到各个房间。
