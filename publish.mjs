#!/usr/bin/env node
/**
 * 百家号一键发布工具 v2
 * 用法: 
 *   发布:   source .bjh_cookies.env && node publish.mjs --title "标题" --file article.txt
 *   预览:   source .bjh_cookies.env && node publish.mjs --title "标题" --file article.txt --preview-only
 *   存稿:   source .bjh_cookies.env && node publish.mjs --title "标题" --file article.txt --draft
 *   无头:   ... --headless
 */

import { chromium } from 'playwright';
import fs from 'fs';

const args = process.argv.slice(2);
const getArg = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i+1] : null; };

const TITLE = getArg('--title');
const CONTENT_FILE = getArg('--file');
const CONTENT_DIRECT = getArg('--content');
const HEADLESS = args.includes('--headless');
const PREVIEW_ONLY = args.includes('--preview-only');
const SAVE_DRAFT = args.includes('--draft');
const COOKIE_STR = process.env.BJH_COOKIES;

let CONTENT = CONTENT_DIRECT || '';
if (CONTENT_FILE && fs.existsSync(CONTENT_FILE)) {
  CONTENT = fs.readFileSync(CONTENT_FILE, 'utf-8');
}

if (!COOKIE_STR) { console.error('❌ 请设置 BJH_COOKIES'); process.exit(1); }
if (!TITLE) { console.error('❌ 请提供 --title'); process.exit(1); }
if (!CONTENT) { console.error('❌ 请提供 --content 或 --file'); process.exit(1); }

const cookies = COOKIE_STR.split(';').map(pair => {
  const [name, ...rest] = pair.trim().split('=');
  return { name: name.trim(), value: rest.join('=').trim(), domain: '.baidu.com', path: '/' };
});

async function waitAndRetry(page, selector, fn, maxRetries = 5) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await page.waitForSelector(selector, { timeout: 5000 });
      return await fn();
    } catch (e) {
      console.log(`  ⏳ 等待 "${selector}" (${i+1}/${maxRetries})`);
      await page.waitForTimeout(2000);
    }
  }
  throw new Error(`超时: ${selector}`);
}

async function main() {
  console.log('🌾 小禾: 百家号自动发布\n');

  const browser = await chromium.launch({ headless: HEADLESS });
  const context = await browser.newContext({
    viewport: HEADLESS ? { width: 1440, height: 900 } : null,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  });
  await context.addCookies(cookies);
  const page = await context.newPage();

  // === 1. Open editor ===
  console.log('📂 打开图文编辑器...');
  await page.goto('https://baijiahao.baidu.com/builder/rc/edit?type=news&is_from_cms=1', {
    waitUntil: 'domcontentloaded', timeout: 30000
  });

  // Wait for JS to render - wait for contentEditable
  try {
    await page.waitForSelector('[contenteditable="true"]', { timeout: 20000 });
    console.log('✅ 编辑器已加载');
  } catch (e) {
    // Check if redirected to login
    if (page.url().includes('passport')) {
      console.error('❌ Cookie已过期，请重新登录');
      await browser.close(); process.exit(1);
    }
    console.error('❌ 编辑器加载超时');
    await browser.close(); process.exit(1);
  }
  await page.waitForTimeout(2000);

  // === 1.5 Dismiss popups ===
  // Close any onboarding/feature popup that might block interactions
  const popupDismissed = await page.evaluate(() => {
    const all = document.querySelectorAll('button, [class*="btn"], div[role="button"], span');
    for (const el of all) {
      if (el.textContent?.trim() === '我知道了' && el.offsetParent !== null) {
        el.click();
        return true;
      }
    }
    return false;
  });
  if (popupDismissed) {
    console.log('✅ 已关闭新手引导弹窗');
    await page.waitForTimeout(1000);
  }

  // Also check for and dismiss any other common popups
  const otherDismissed = await page.evaluate(() => {
    const closeBtns = document.querySelectorAll('[class*="close"], [class*="Close"], [class*="btn-close"]');
    for (const el of closeBtns) {
      if (el.offsetParent !== null && el.getBoundingClientRect().width > 0) {
        el.click();
        return true;
      }
    }
    return false;
  });
  if (otherDismissed) {
    console.log('✅ 已关闭弹出层');
    await page.waitForTimeout(1000);
  }

  // === 2. Fill title ===
  console.log(`\n📝 填写标题...`);
  
  // Find the title input: visible text input at the top of the page
  const titleSelector = await page.evaluate(() => {
    const inputs = document.querySelectorAll('input[type="text"]');
    for (const el of inputs) {
      const r = el.getBoundingClientRect();
      if (r.y > 30 && r.y < 200 && r.width > 100) {
        // Generate a unique selector
        if (el.id) return '#' + el.id;
        if (el.name) return 'input[name="' + el.name + '"]';
        if (el.className) {
          // Use the first unique class
          const cls = el.className.split(' ').find(c => c.startsWith('cheetah-input') || c.startsWith('css-'));
          if (cls) return 'input.' + cls.replace(/ /g, '.');
        }
        return null; // fallback: use index
      }
    }
    return null;
  });

  let titleInput;
  if (titleSelector) {
    titleInput = await page.$(titleSelector);
  } else {
    // Fallback: get first visible text input by index
    const inputs = await page.$$('input[type="text"]');
    for (const el of inputs) {
      const r = await el.boundingBox();
      if (r && r.y > 30 && r.y < 200) {
        titleInput = el;
        break;
      }
    }
  }

  if (!titleInput) {
    console.error('❌ 找不到标题输入框');
    console.log('  此时页面上可见的 input:', await page.evaluate(() => {
      return Array.from(document.querySelectorAll('input[type="text"]')).map(el => ({
        y: Math.round(el.getBoundingClientRect().y),
        w: Math.round(el.getBoundingClientRect().width),
        placeholder: el.placeholder
      }));
    }));
    await browser.close(); process.exit(1);
  }

  await titleInput.click();
  await page.waitForTimeout(500);
  await titleInput.fill('');
  await page.waitForTimeout(300);
  await titleInput.fill(TITLE);
  console.log(`✅ 标题已填入: "${TITLE.slice(0, 30)}..."`);

  // === 3. Fill content ===
  console.log('\n📝 填写正文...');
  
  const paragraphs = CONTENT.split('\n').filter(p => p.trim());
  const contentHTML = paragraphs.map(p => `<p>${p.trim()}</p>`).join('');

  // Find the contentEditable editor div
  const editors = await page.$$('[contenteditable="true"]');
  let editor = null;
  for (const el of editors) {
    const r = await el.boundingBox();
    if (r && r.width > 400 && r.y > 140) {
      editor = el;
      break;
    }
  }

  if (editor) {
    await editor.click();
    await page.waitForTimeout(500);
    await editor.evaluate(el => el.innerHTML = '');
    await editor.evaluate((el, html) => {
      el.innerHTML = html;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, contentHTML);
    console.log('✅ 正文已填入');
  } else {
    // Try UEditor iframe fallback
    console.log('  ⚠️ 尝试 UEditor iframe...');
    const ueditor = page.frame('ueditor_0');
    if (ueditor) {
      const body = await ueditor.$('body');
      if (body) {
        await body.evaluate((el, html) => {
          el.innerHTML = html;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }, contentHTML);
        console.log('✅ 正文已通过 UEditor 填入');
      }
    }
  }

  await page.waitForTimeout(1000);

  // === 4. Publish / Preview / Draft ===
  const actionLabel = PREVIEW_ONLY ? '预览' : SAVE_DRAFT ? '存草稿' : '发布';
  console.log(`\n🚀 ${actionLabel}...`);

  let actionBtn = null;
  for (const el of await page.$$('button, [class*="btn"], [class*="Btn"], [role="button"]')) {
    const text = await el.textContent();
    if (text && (text.trim() === actionLabel || text.trim().includes(actionLabel))) {
      const r = await el.boundingBox();
      if (r) {
        actionBtn = el;
        break;
      }
    }
  }

  if (actionBtn) {
    await actionBtn.click();
    console.log(`✅ 已点击"${actionLabel}"`);
    await page.waitForTimeout(2000);

    // If publishing, handle confirm dialog
    if (!PREVIEW_ONLY && !SAVE_DRAFT) {
      let confirmBtn = null;
      for (const el of await page.$$('button')) {
        const t = (await el.textContent())?.trim();
        if ((t === '确认发布' || t === '确定' || t === '发布' || t === '确认' || t === '我知道了') && await el.boundingBox()) {
          confirmBtn = el;
          break;
        }
      }
      
      if (confirmBtn) {
        await confirmBtn.click();
        console.log('✅ 已确认发布');
        await page.waitForTimeout(3000);
        
        // Check for success message
        const pageText = await page.evaluate(() => document.body.innerText);
        if (pageText.includes('发布成功') || pageText.includes('提交成功') || pageText.includes('审核')) {
          console.log('🎉 文章已成功提交！');
        }
      }
    }
  } else {
    console.log(`❌ 找不到"${actionLabel}"按钮`);
  }

  // Screenshot
  await page.screenshot({ path: 'publish_result.png', fullPage: false });
  console.log('\n📸 截图: publish_result.png');

  if (!HEADLESS) {
    console.log('\n🔍 浏览器保持打开，手动检查。Ctrl+C 退出。');
    await new Promise(() => {});
  } else {
    await page.waitForTimeout(2000);
    await browser.close();
    console.log('\n✅ 完成');
  }
}

main().catch(err => {
  console.error('❌ 错误:', err.message);
  process.exit(1);
});
