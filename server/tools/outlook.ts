import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ConnectionPool } from '../bridge.ts'
import { withTool } from '../tool-helpers.ts'

/**
 * Outlook tools for Gemini for Msft Local.
 *
 * Wraps the Office.js Mailbox API (`Office.context.mailbox.item`) exposed via
 * `OutlookHostBridge.run` in addin/app.js (inspired by the Apache-2.0
 * GoogleCloudPlatform/gemini-for-microsoft-365 OutlookAdapter).
 *
 * Supports MessageRead, MessageCompose, AppointmentRead, and AppointmentCompose
 * modes, segmented multi-turn thread reading, grounded reply/draft insertion,
 * and cross-app workflows with Word, Excel, and PowerPoint.
 */

function resolveOutlookTarget(pool: ConnectionPool, emailId?: string) {
  if (emailId) return pool.resolveTarget(emailId)
  const outlookConns = [...pool.entries()].filter(([, c]) => c.host === 'Outlook' && c.ready)
  if (outlookConns.length === 1) return outlookConns[0][1]
  if (outlookConns.length > 1) {
    throw new Error(
      `Multiple Outlook items connected. Specify emailId from list_emails: ${outlookConns.map(([id]) => id).join(', ')}`,
    )
  }
  throw new Error('No Outlook email or calendar item connected. Open an email in Outlook and click Gemini for Msft.')
}

async function execOutlook(
  pool: ConnectionPool,
  emailId: string | undefined,
  args: unknown,
  body: string,
): Promise<unknown> {
  const target = resolveOutlookTarget(pool, emailId)
  const code = `var args = ${JSON.stringify(args)};\n${body}`
  return pool.sendCommand('executeCode', { code }, target.ws)
}

export function registerOutlookTools(
  server: McpServer,
  pool: ConnectionPool,
  _getSessionId: () => string | undefined,
  _getActiveSessionCount: () => number,
): void {
  server.tool(
    'list_emails',
    'Lists all Microsoft Outlook emails or calendar items currently connected to the bridge server. Use this to discover active Outlook items (and their emailId) for cross-app workflows with Word, Excel, and PowerPoint.',
    withTool(async () => {
      const emails = []
      for (const [id, conn] of pool.entries()) {
        if (conn.host !== 'Outlook') continue
        emails.push({
          emailId: id,
          subject: conn.filePath,
          ready: conn.ready,
        })
      }
      return {
        content: [
          {
            type: 'text' as const,
            text:
              emails.length === 0
                ? 'No Outlook emails connected. Open an email in Outlook and click the Gemini for Msft button.'
                : JSON.stringify(emails, null, 2),
          },
        ],
      }
    }),
  )

  server.tool(
    'read_email',
    'Reads the full envelope metadata (subject, from, to, cc, date, mode read/compose, appointment start/end/location, attachments list, participants) and segmented email thread body of the active Outlook item.',
    {
      emailId: z.string().optional().describe('Target emailId from list_emails. Optional when one Outlook item is open.'),
    },
    withTool(async ({ emailId }) => {
      const data = await execOutlook(
        pool,
        emailId,
        {},
        `return await context.readMailContext();`,
      )
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
      }
    }),
  )

  server.tool(
    'draft_email_reply',
    'Inserts or replaces draft email content in Outlook Compose mode, or launches a Reply / Reply All draft form in Outlook Read mode. Optionally sets the subject in Compose mode.',
    {
      bodyHtml: z
        .string()
        .describe('Clean HTML or plain text body for the email/reply (e.g. "<p>Hola Ana,</p><p>...</p>").'),
      mode: z
        .enum(['smart', 'prepend', 'append', 'replace_all', 'reply', 'reply_all'])
        .optional()
        .describe(
          'Insertion mode: "smart" (at cursor in compose / Reply form in read), "prepend", "append", "replace_all" (overwrite draft), "reply", or "reply_all".',
        ),
      subject: z.string().optional().describe('Optional subject line to set (only applies in Compose mode).'),
      emailId: z.string().optional().describe('Target emailId from list_emails.'),
    },
    withTool(async ({ bodyHtml, mode, subject, emailId }) => {
      const result = await execOutlook(
        pool,
        emailId,
        { bodyHtml, mode: mode || 'smart', subject: subject || '' },
        `
if (args.subject && context.isComposeMode()) {
  await context.setSubject(args.subject);
}
return await context.insertContent(args.bodyHtml, args.mode);
`,
      )
      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      }
    }),
  )

  server.tool(
    'execute_outlookjs',
    'Execute custom Outlook Office.js code inside OutlookHostBridge.run(async (context, Outlook) => { ... }) where context provides mailbox, item, readMailContext(), insertContent(), setSubject(), and promisify().',
    {
      code: z.string().describe('Async JS code using context and Outlook (Office.context.mailbox).'),
      emailId: z.string().optional().describe('Target emailId from list_emails.'),
    },
    withTool(async ({ code, emailId }) => {
      const result = await execOutlook(pool, emailId, {}, code)
      return {
        content: [
          {
            type: 'text' as const,
            text: typeof result === 'string' ? result : JSON.stringify(result ?? { ok: true }, null, 2),
          },
        ],
      }
    }),
  )
}
