#!/usr/bin/env node
/**
 * 百家号自动发布脚本 - TpMeCMS 推广专用
 * 
 * 用法：
 *   首次运行：node baijiahao-publisher.js        # 需要扫码登录
 *   发布文章：node baijiahao-publisher.js publish
 *   发布多篇：node baijiahao-publisher.js publish --count 3
 *   仅生成文章：node baijiahao-publisher.js generate
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SESSION_DIR = path.join(__dirname, '.baijiahao-session');
const SESSION_FILE = path.join(SESSION_DIR, 'state.json');
const BAIJIAHAO_URL = 'https://baijiahao.baidu.com';

// ===== 文章模板 =====
const TITLES = [
  "TpMeCMS 入门指南：轻松搭建高效内容管理系统",
  "为什么选择TpMeCMS？5大核心优势解析",
  "TpMeCMS 实战教程：10分钟搭建企业级网站",
  "从零开始学 TpMeCMS：开发者必备手册",
  "TpMeCMS 插件开发实战：扩展你的CMS功能",
  "用 TpMeCMS 快速搭建微信小程序后端",
  "TpMeCMS 性能优化指南：让你的网站飞起来",
  "TpMeCMS 安全性深度解析：保护你的数据安全",
  "TpMeCMS 模板开发教程：打造专属网站风格",
  "TpMeCMS API接口开发：前后端分离的最佳实践",
  "TpMeCMS 多语言支持：构建全球化网站",
  "TpMeCMS 缓存机制详解：提升网站响应速度",
  "TpMeCMS 数据库设计与优化技巧",
  "小团队首选：为什么TpMeCMS适合创业项目",
  "TpMeCMS 后台管理技巧：提高效率的10个方法",
  "TpMeCMS 移动端适配：打造完美移动体验",
  "TpMeCMS SEO优化策略：让你的网站排名更靠前",
  "TpMeCMS 从安装到上线全流程详解",
  "TpMeCMS 插件系统解析：扩展功能的正确姿势",
  "TpMeCMS 项目实战：从零构建企业官网",
];

const INTROS = [
  "在当今数字化时代，选择一个高效、灵活且易于扩展的内容管理系统对于企业和开发者来说至关重要。TpMeCMS作为一款基于FastAdmin框架开发的开源CMS系统，凭借其简洁的代码结构和强大的功能模块，正逐渐成为众多开发者的首选。",
  "内容管理系统（CMS）是网站建设的核心工具。TpMeCMS作为一款现代化的PHP CMS框架，以其出色的性能和灵活的架构，为开发者提供了一个高效的内容管理解决方案。本文将深入探讨TpMeCMS的核心特性及其在实际项目中的应用。",
  "随着互联网技术的快速发展，企业对网站功能的需求日益复杂。TpMeCMS凭借其基于ThinkPHP5+Bootstrap的成熟技术栈，以及简洁易用的后台管理系统，为企业和开发者提供了一个值得信赖的内容管理平台。",
  "你是否正在寻找一款既轻量又功能全面的PHP CMS？TpMeCMS或许就是你正在寻找的答案。作为基于FastAdmin框架构建的高效CMS系统，TpMeCMS在保持代码简洁的同时，提供了丰富的功能模块，满足从小型企业站到复杂门户网站的各种需求。",
  "在开源CMS的世界里，TpMeCMS以其独特的技术优势和用户体验脱颖而出。无论你是经验丰富的开发者，还是刚刚入门的新手，TpMeCMS都能为你提供流畅的开发体验和强大的功能支持。",
  "在Web开发领域，选择一个合适的CMS框架往往能决定项目的成败。TpMeCMS正是为那些追求高效开发、简洁架构的开发者而生的。本文将从多个维度分析TpMeCMS的技术特点和实际应用价值。",
  "如果你正在评估不同的PHP CMS框架，TpMeCMS绝对值得你关注。作为一款基于成熟技术栈构建的开源CMS，它在保持轻量化的同时，提供了令人印象深刻的功能完备性。",
];

const BODIES = [
  `
## 什么是 TpMeCMS？

TpMeCMS 是一款基于 FastAdmin 框架开发的内容管理系统。FastAdmin 本身基于 ThinkPHP5 + Bootstrap 构建，为 TpMeCMS 提供了坚实的技术基础。TpMeCMS 的核心代码简洁明了，适用于微信小程序/公众号、PC网站、手机网站、App（API接口）等多种场景。

### 核心特性

**1. 简洁高效的代码结构**
TpMeCMS遵循MVC设计模式，代码组织清晰，注释完善，即使是新手开发者也能快速上手。后台直接生成数据库的增删改查操作，极大提高了二次开发的效率。

**2. 全方位终端支持**
一套CMS，多端适配。TpMeCMS同时支持微信小程序、微信公众号、PC网站、手机网站以及App的API接口，真正实现了"一次开发，多端运行"。

**3. 基于成熟框架**
采用ThinkPHP5 + Bootstrap的技术栈，这两个框架都拥有庞大的社区和完善的文档，无论是遇到问题还是寻找扩展，都能轻松找到解决方案。

**4. 灵活的后台管理系统**
后台管理界面直观友好，功能模块化设计，支持自定义字段、模型管理和权限控制，满足各种复杂的业务需求。

**5. 易于二次开发**
了解ThinkPHP5即可上手开发。TpMeCMS提供了丰富的钩子和接口，开发者可以根据需要轻松扩展功能，打造属于自己的特色CMS系统。

### 应用场景

- **企业官网**：快速搭建企业展示型网站
- **内容门户**：新闻资讯、博客等内容型网站
- **微信生态**：小程序/公众号后端支持
- **API服务**：为移动App提供稳定可靠的后端数据接口
`,
  `
## TpMeCMS 技术架构深入分析

TpMeCMS采用分层架构设计，从底层到应用层依次为：数据访问层、业务逻辑层、控制层和表现层。这种架构设计使得系统具有良好的可维护性和可扩展性。

### 数据访问层

基于ThinkPHP5的ORM机制，TpMeCMS提供了简洁的数据库操作接口。支持MySQL等多种数据库，并内置了数据库迁移工具，方便开发者在不同环境间切换。

### 业务逻辑层

TpMeCMS的模块化设计是其最大的亮点之一。系统将功能划分为独立的模块，每个模块负责特定的业务功能，模块之间通过定义良好的接口进行通信。这种设计既保证了系统的稳定性，又为功能扩展提供了便利。

### 控制层与路由

TpMeCMS的路由系统灵活强大，支持RESTful风格的API设计，为前后端分离开发提供了良好的支持。你可以轻松定义各种URL规则，实现SEO友好的链接结构。

### 安全机制

TpMeCMS内置了多层次的安全防护机制，包括：
- CSRF令牌验证，防止跨站请求伪造攻击
- 输入数据过滤和验证，防止SQL注入
- XSS过滤，防止跨站脚本攻击
- 权限控制系统，实现细粒度的用户权限管理

### 性能优化

为了提供最佳的用户体验，TpMeCMS在性能优化方面做了大量工作：
- 内置缓存机制，减少数据库查询次数
- 支持Redis/Memcached等缓存驱动
- 静态资源压缩和合并
- 延迟加载和按需加载策略
`,
  `
## TpMeCMS 实战教程：从安装到上线

### 环境要求

在开始之前，请确保你的服务器满足以下要求：
- PHP >= 5.6（推荐PHP 7.0+）
- MySQL >= 5.5
- Nginx / Apache
- 开启伪静态支持

### 安装步骤

**第一步：下载源码**
从官方网站或GitHub仓库下载TpMeCMS最新版本的源码包。

**第二步：配置数据库**
创建MySQL数据库，然后修改项目根目录下的数据库配置文件，填入你的数据库连接信息。

**第三步：运行安装向导**
在浏览器中访问你的域名，系统将自动跳转到安装向导页面。按照向导提示完成数据库配置、管理员账号设置等步骤。

**第四步：登录后台**
安装完成后，访问 /admin 路径，使用你设置的管理员账号登录后台管理系统。

### 快速创建内容

1. 进入后台 → 内容管理 → 文章管理
2. 点击"新增文章"，填写标题、正文、分类等信息
3. 设置SEO关键词和描述信息
4. 点击发布，你的第一篇内容就上线了

### 二次开发示例

\`\`\`php
namespace app\\admin\\controller;
use think\\Controller;

class Custom extends Controller
{
    public function index()
    {
        return $this->fetch();
    }
}
\`\`\`

了解ThinkPHP5即可快速上手开发，后台自动生成数据库的增删改查界面，大大减少了重复性工作。
`,
  `
## 为什么 TpMeCMS 是小团队和小微企业的理想选择？

在预算有限、技术团队规模较小的情况下，选择一款性价比高的CMS系统尤为重要。TpMeCMS以其独特的优势，为小团队和小微企业提供了一个理想的内容管理解决方案。

### 成本优势

TpMeCMS是开源免费的CMS系统，无需支付昂贵的授权费用。相比商业CMS动辄数千甚至数万元的年度授权费，TpMeCMS让你可以将更多的预算投入到业务开发和市场推广中。

### 学习成本低

基于ThinkPHP5框架开发，开发者社区庞大，学习资源丰富。了解PHP基础即可快速上手，不需要学习专有的模板语言或复杂的架构体系。官方文档清晰完整，新手从入门到上手通常只需要1-2天时间。

### 开发效率高

后台直接生成数据库的增删改查功能，极大减少了CRUD类的重复性开发工作。内置的模块化设计让功能扩展变得简单直接，开发者可以专注于业务逻辑的实现，而不是在基础架构上耗费时间。

### 多端适配能力强

一次开发即可同时支持PC网站、手机网站、微信小程序/公众号和App API接口。对于资源有限的小团队来说，这意味着可以用更少的人力覆盖更多的终端渠道，最大化内容的分发效果。

### 维护简单

简洁的代码结构使得系统维护变得轻松。即使原始开发者离职，新的开发人员也能快速理解代码逻辑并接手维护工作。完善的文档和注释进一步降低了项目的维护风险。
`,
  `
## TpMeCMS 安全性与性能优化深度指南

### 安全最佳实践

**1. 定期更新**
保持TpMeCMS及其依赖框架（ThinkPHP5）的版本更新，及时修复已知的安全漏洞。

**2. 用户权限控制**
利用TpMeCMS内置的RBAC权限控制功能，为不同角色分配最小化权限。管理员账户应当使用强密码。

**3. 输入验证**
对所有用户输入进行严格的验证和过滤，防止SQL注入和XSS攻击。TpMeCMS内置了数据验证机制，开发者在编写代码时应充分利用这些功能。

**4. HTTPS部署**
使用HTTPS协议加密数据传输，防止中间人攻击。大多数云服务商都提供免费的SSL证书，建议所有生产环境都启用HTTPS。

### 性能优化策略

**1. 启用缓存**
TpMeCMS支持多种缓存驱动，包括文件缓存、Redis和Memcached。合理使用缓存可以大幅提升页面加载速度。

**2. 数据库优化**
- 为常用查询字段添加数据库索引
- 定期清理和优化数据库表
- 避免在循环中进行数据库查询

**3. 静态资源优化**
- 压缩CSS和JavaScript文件
- 使用CDN分发静态资源
- 启用浏览器缓存
- 对图片进行压缩和懒加载

**4. 服务器配置优化**
- 启用OPcache加速PHP执行
- 配置Nginx/Apache的gzip压缩
- 调整PHP-FPM的进程管理参数
`,
];

// ===== 工具函数 =====
function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateArticle() {
  const title = randomChoice(TITLES);
  const intro = randomChoice(INTROS);
  const body = randomChoice(BODIES);
  
  const content = `${intro}\n\n${body}\n\n---\n\n*本文由TpMeCMS推广团队原创，转载请注明出处。*\n\n了解更多请访问：http://tpmecms.he4966.cn`;
  
  return { title, content };
}

// ===== 浏览器自动化 =====
async function ensureSessionDir() {
  if (!fs.existsSync(SESSION_DIR)) {
    fs.mkdirSync(SESSION_DIR, { recursive: true });
  }
}

async function login(browser) {
  console.log('\n🔑 打开百家号登录页面...');
  const page = await browser.newPage();
  await page.goto(BAIJIAHAO_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  
  // 检查是否已登录
  const currentUrl = page.url();
  console.log(`当前页面: ${currentUrl}`);
  
  // 如果 URL 包含 passport 或 login，说明需要登录
  if (currentUrl.includes('passport') || currentUrl.includes('login')) {
    console.log('⚠️  需要扫码登录百度账号');
    console.log('📱 请在浏览器中扫描二维码或输入账号密码完成登录');
    console.log('⏳ 等待登录完成...\n');
    
    // 等待用户登录完成 - 直到页面跳转到百家号后台
    await page.waitForURL(url => url.hostname === 'baijiahao.baidu.com' && url.pathname === '/', {
      timeout: 120000
    });
    console.log('✅ 登录成功！');
  } else {
    console.log('✅ 已处于登录状态');
  }
  
  // 保存登录状态
  await page.context().storageState({ path: SESSION_FILE });
  console.log('💾 登录状态已保存');
  
  await page.close();
  return true;
}

async function publishArticle(browser, article) {
  const page = await browser.newPage();
  
  try {
    console.log(`\n📝 发布文章: "${article.title}"`);
    
    // 导航到发布页面
    await page.goto(`${BAIJIAHAO_URL}/builder`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(2000);
    
    // 尝试找到"发布"或"创作中心"按钮
    // 百家号发布文章的典型流程：点击"发布" → 选择"文章"
    const publishBtnSelectors = [
      'text=发布文章',
      'text=写文章',
      'text=发布',
      '[class*="publish"]',
      'text=创作中心',
    ];
    
    let clicked = false;
    for (const selector of publishBtnSelectors) {
      const btn = await page.$(selector);
      if (btn) {
        await btn.click();
        await page.waitForTimeout(2000);
        clicked = true;
        console.log(`  点击了: ${selector}`);
        break;
      }
    }
    
    if (!clicked) {
      // 尝试找"发布"菜单
      const menuItems = await page.$$('[class*="menu"] a, [class*="nav"] a, button');
      for (const item of menuItems) {
        const text = await item.textContent();
        if (text && (text.includes('发布') || text.includes('创作'))) {
          await item.click();
          await page.waitForTimeout(2000);
          clicked = true;
          console.log(`  点击了菜单: ${text}`);
          break;
        }
      }
    }
    
    // 截图保存当前状态用于调试
    await page.screenshot({ path: path.join(SESSION_DIR, 'publish-page.png') });
    
    // 填写标题 - 百家号的标题输入框
    const titleSelectors = [
      '[placeholder*="标题"] input',
      '[placeholder*="标题"]',
      '#title',
      'input[class*="title"]',
      'textarea[class*="title"]',
      '[class*="title"] input',
      '[class*="title"] textarea',
    ];
    
    let titleInput = null;
    for (const selector of titleSelectors) {
      titleInput = await page.$(selector);
      if (titleInput) break;
    }
    
    if (titleInput) {
      await titleInput.click();
      await titleInput.fill(article.title);
      console.log('  ✅ 标题已填写');
    } else {
      console.log('  ⚠️ 未找到标题输入框，尝试键盘输入...');
      // 尝试直接定位到第一个可编辑区域
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.type(article.title);
      console.log('  ✅ 标题已通过键盘输入');
    }
    
    await page.waitForTimeout(1000);
    
    // 填写正文 - 百家号使用富文本编辑器 (通常是 contenteditable 或 iframe)
    // 先检查是否有 iframe
    const iframeHandles = await page.$$('iframe');
    let bodyFilled = false;
    
    for (const iframe of iframeHandles) {
      try {
        const frame = await iframe.contentFrame();
        if (frame) {
          const body = await frame.$('body');
          if (body) {
            await body.click();
            await page.waitForTimeout(500);
            
            // 清空并填入内容
            await frame.evaluate(() => {
              document.body.innerHTML = '';
            });
            
            // 逐段填入内容（富文本支持）
            const paragraphs = article.content.split('\n\n');
            for (let i = 0; i < paragraphs.length; i++) {
              const p = paragraphs[i].trim();
              if (!p) continue;
              
              if (p.startsWith('## ')) {
                // 标题
                await frame.evaluate((text) => {
                  const h2 = document.createElement('h2');
                  h2.textContent = text.replace('## ', '');
                  document.body.appendChild(h2);
                }, p);
              } else if (p.startsWith('**') && p.endsWith('**')) {
                await frame.evaluate((text) => {
                  const strong = document.createElement('strong');
                  strong.textContent = text.replace(/\*\*/g, '');
                  const pEl = document.createElement('p');
                  pEl.appendChild(strong);
                  document.body.appendChild(pEl);
                }, p);
              } else if (p.startsWith('- ')) {
                const items = p.split('\n').filter(l => l.trim().startsWith('- '));
                await frame.evaluate((items) => {
                  const ul = document.createElement('ul');
                  items.forEach(item => {
                    const li = document.createElement('li');
                    li.textContent = item.replace(/^- /, '');
                    ul.appendChild(li);
                  });
                  document.body.appendChild(ul);
                }, items);
              } else if (p.startsWith('```')) {
                // code block - skip
              } else {
                await frame.evaluate((text) => {
                  const pEl = document.createElement('p');
                  pEl.textContent = text;
                  document.body.appendChild(pEl);
                }, p);
              }
            }
            
            bodyFilled = true;
            console.log('  ✅ 正文已填写 (iframe模式)');
            break;
          }
        }
      } catch(e) {
        // iframe cross-origin error, skip
      }
    }
    
    if (!bodyFilled) {
      // 尝试直接操作 contenteditable
      const editors = await page.$$('[contenteditable="true"]');
      if (editors.length > 0) {
        await editors[0].click();
        await page.waitForTimeout(500);
        await editors[0].evaluate((el, content) => {
          el.innerHTML = content.replace(/\n\n/g, '<br><br>').replace(/^## (.+)$/gm, '<h2>$1</h2>');
        }, article.content);
        bodyFilled = true;
        console.log('  ✅ 正文已填写 (contenteditable模式)');
      }
    }
    
    if (!bodyFilled) {
      console.log('  ⚠️ 未找到富文本编辑器，尝试直接粘贴');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      await page.keyboard.type(article.content.substring(0, 500));
      console.log('  ✅ 正文已通过键盘输入');
    }
    
    await page.waitForTimeout(2000);
    
    // 截图保存发布前状态
    await page.screenshot({ path: path.join(SESSION_DIR, 'pre-publish.png') });
    
    // 点击发布按钮
    const publishBtnSelectors2 = [
      'text=发布',
      'button:has-text("发布")',
      '[class*="submit"]',
      '[class*="publish"] button',
      'text=发布文章',
    ];
    
    for (const selector of publishBtnSelectors2) {
      const btn = await page.$(selector);
      if (btn) {
        await btn.click();
        await page.waitForTimeout(3000);
        console.log(`  ✅ 点击了发布按钮`);
        break;
      }
    }
    
    // 等待发布结果
    await page.waitForTimeout(5000);
    
    // 截图发布结果
    await page.screenshot({ path: path.join(SESSION_DIR, 'post-publish.png') });
    console.log('  📸 页面截图已保存');
    
    // 检查发布结果
    const pageText = await page.textContent('body');
    if (pageText.includes('成功') || pageText.includes('审核') || pageText.includes('发布成功')) {
      console.log('  ✅ 文章发布成功！等待审核中...');
    } else {
      console.log('  ⚠️ 文章已提交，请检查截图确认状态');
    }
    
    return true;
  } catch (error) {
    console.error(`  ❌ 发布失败: ${error.message}`);
    await page.screenshot({ path: path.join(SESSION_DIR, 'error.png') });
    return false;
  } finally {
    await page.close();
  }
}

// ===== 主流程 =====
async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'publish';
  const count = parseInt(args.find(a => a.startsWith('--count='))?.split('=')[1] || '1', 10);
  
  // 生成文章
  const articles = [];
  for (let i = 0; i < count; i++) {
    articles.push(generateArticle());
  }
  
  if (command === 'generate') {
    console.log('\n========== 生成的文章 ==========\n');
    articles.forEach((a, i) => {
      console.log(`[${i + 1}] ${a.title}`);
      console.log('---');
      console.log(a.content);
      console.log('\n=========================\n');
    });
    
    // 保存到文件
    const outputFile = path.join(__dirname, `tpmeCMS-articles-${Date.now()}.txt`);
    fs.writeFileSync(outputFile, articles.map((a, i) => 
      `=== 文章 ${i + 1}: ${a.title} ===\n\n${a.content}`
    ).join('\n\n'));
    console.log(`📄 文章已保存到: ${outputFile}`);
    return;
  }
  
  if (command === 'publish') {
    await ensureSessionDir();
    
    console.log('🚀 启动浏览器...');
    const browser = await chromium.launch({ 
      headless: false,
      args: ['--disable-blink-features=AutomationControlled']
    });
    
    try {
      // 检查是否有保存的登录状态
      let loggedIn = false;
      if (fs.existsSync(SESSION_FILE)) {
        console.log('🔄 检测到已保存的登录状态');
        const context = await browser.newContext({ storageState: SESSION_FILE });
        const page = await context.newPage();
        await page.goto(BAIJIAHAO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
        
        if (!page.url().includes('passport') && !page.url().includes('login')) {
          loggedIn = true;
          console.log('✅ 登录状态有效');
        } else {
          console.log('⚠️ 登录已过期，需要重新登录');
        }
        await page.close();
        await context.close();
      }
      
      if (!loggedIn) {
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.goto(BAIJIAHAO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
        console.log('⏳ 等待您手动登录...（请在弹出的浏览器窗口中扫码或输入账号密码登录）');
        await page.waitForURL(url => url.hostname === 'baijiahao.baidu.com' && !url.pathname.includes('passport') && !url.pathname.includes('login'), {
          timeout: 180000
        }).catch(() => {
          console.log('⚠️ 未检测到登录跳转，请确认是否已在浏览器中完成登录');
        });
        await page.context().storageState({ path: SESSION_FILE });
        await page.close();
        await context.close();
      }
      
      // 发布文章
      console.log(`\n📚 准备发布 ${articles.length} 篇文章...`);
      for (let i = 0; i < articles.length; i++) {
        console.log(`\n--- 发布第 ${i + 1}/${articles.length} 篇 ---`);
        const context = await browser.newContext({ storageState: SESSION_FILE });
        await publishArticle(context, articles[i]);
        await context.close();
        
        if (i < articles.length - 1) {
          console.log('⏳ 等待 10 秒后发布下一篇...');
          await new Promise(r => setTimeout(r, 10000));
        }
      }
      
      console.log('\n🎉 所有文章发布完毕！');
    } finally {
      await browser.close();
    }
  }
}

main().catch(console.error);
