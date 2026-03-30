import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(req: NextRequest) {
  try {
    const { projectDescription, licenseType, attribution, restrictions } = await req.json();

    if (!projectDescription) {
      return NextResponse.json({ error: 'Project description is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });

    let licenseSpecificInstructions = '';
    switch (licenseType) {
      case 'MIT License':
        licenseSpecificInstructions = 'Generate a proper MIT License. Include: the copyright notice (year and copyright holder), permission notice with the full MIT license text, and a short permission grant. The MIT license is simple: do whatever you want with this software as long as you include the copyright notice and license text.';
        break;
      case 'Apache License 2.0':
        licenseSpecificInstructions = 'Generate a proper Apache License 2.0. Include: copyright header, Apache 2.0 license text, NOTICE file section (if applicable), and relevant patents section. This license provides patent grants, requires attribution, and prohibits trademark use.';
        break;
      case 'GNU GPL v3':
        licenseSpecificInstructions = 'Generate a proper GNU General Public License v3 (GPLv3). Include: full GPLv3 preamble explaining the freedoms, terms, conditions, and warranty disclaimer. Emphasize that the license is for "free software," requires source code distribution for derivatives, and includes patent provisions.';
        break;
      case 'GNU AGPL v3':
        licenseSpecificInstructions = 'Generate a proper GNU Affero General Public License v3 (AGPLv3). This is like GPLv3 but requires source code even for network use. Include the AGPLv3 preamble, full terms, and a strong copyleft provision for network use.';
        break;
      case 'GNU LGPL v3':
        licenseSpecificInstructions = 'Generate a proper GNU Lesser General Public License v3 (LGPLv3). This is a weaker copyleft license. Include the LGPLv3 preamble and terms, noting that LGPL allows linking without the full source code being subject to LGPL (though modifications to the LGPL library itself must be shared).';
        break;
      case 'Mozilla Public License 2.0':
        licenseSpecificInstructions = 'Generate a proper MPL 2.0. This is a modular license. Include: MPL 2.0 header, file-level licensing instructions, patent grants, and the full MPL 2.0 license text. MPL allows mixing of licensed files under different licenses while keeping modifications to MPL-licensed files under MPL.';
        break;
      case 'BSD 3-Clause':
        licenseSpecificInstructions = 'Generate a proper BSD 3-Clause License. Include: copyright line, the three paragraphs of the 3-Clause BSD license. This license prohibits using the names of contributors for promotional purposes without written permission.';
        break;
      case 'BSD 2-Clause':
        licenseSpecificInstructions = 'Generate a proper BSD 2-Clause (Simplified/FreeBSD) License. Include: copyright line and the two paragraphs. Simpler than 3-Clause — no endorsement clause.';
        break;
      case 'Creative Commons Zero (CC0)':
        licenseSpecificInstructions = 'Generate a proper CC0 (Public Domain Dedication). Include: CC0 legal code summary, the full waiver of rights, and the fallback license terms in case the waiver is unenforceable. CC0 is the strongest public domain dedication.';
        break;
      case 'Creative Commons BY':
        licenseSpecificInstructions = 'Generate a proper Creative Commons Attribution (CC BY) license. Include: CC BY 4.0 summary, the six license elements, and full legal code. CC BY is the most permissive CC license — only requires attribution.';
        break;
      case 'Creative Commons BY-SA':
        licenseSpecificInstructions = 'Generate a proper Creative Commons Attribution-ShareAlike (CC BY-SA) license. Include: CC BY-SA 4.0 summary, share-alike requirement, and full legal code. This is a copyleft CC license.';
        break;
      case 'Creative Commons BY-NC':
        licenseSpecificInstructions = 'Generate a proper Creative Commons Attribution-NonCommercial (CC BY-NC) license. Include: CC BY-NC 4.0 summary, non-commercial restriction interpretation, and full legal code.';
        break;
      case 'Proprietary / Commercial':
        licenseSpecificInstructions = 'Generate a comprehensive Proprietary/Commercial Software License. Include: grant of license (limited, non-exclusive, non-transferable), restrictions (no reverse engineering, no redistribution, no modification, no sublicensing), intellectual property ownership, warranty disclaimer, limitation of liability, termination provisions, and governing law.';
        break;
      case 'Custom License':
        licenseSpecificInstructions = 'Generate a Custom Open Source/Commercial License tailored to the project. Include all standard provisions: definitions, grant of license, restrictions, intellectual property, warranty disclaimer, limitation of liability, termination, and governing law. Adapt terms to the specific use case described.';
        break;
    }

    const prompt = `You are an expert in open source licensing and software intellectual property law. Generate a professional, legally-meaningful license agreement for the following project.

PROJECT: ${projectDescription}
LICENSE TYPE: ${licenseType}
ATTRIBUTION REQUIREMENTS: ${attribution || 'Standard attribution per the license type'}
USAGE RESTRICTIONS: ${restrictions || 'Standard restrictions per the license type'}

${licenseSpecificInstructions}

For each license, the output should include:
1. A copyright notice header at the top
2. The full license text appropriate for the license type
3. If open source: a plain-English explanation of what users can and cannot do with the software
4. If proprietary: comprehensive commercial terms

If this is a multi-file software project, include instructions for placing license headers in individual source files.

Output only the raw license text (no extra commentary). Format it clearly with section numbers or headings as appropriate for the license type.`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are an expert open source licensing attorney. Generate accurate, standard-compliant open source and proprietary license agreements. For standard licenses (MIT, Apache, GPL, etc.), reproduce the official license text accurately. Do not hallucinate license text — use known standard language.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.5,
      max_tokens: 3000,
    });

    const output = completion.choices[0]?.message?.content || 'No output generated.';

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error('License generation error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
