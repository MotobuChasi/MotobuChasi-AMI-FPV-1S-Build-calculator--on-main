import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const cliFile = formData.get('cli') as File | null;
    const frameMaterial = formData.get('frameMaterial') as string;

    let cliText = '';
    if (cliFile) {
      cliText = await cliFile.text();
    }

    let tuningCommands = '\n# --- AUTO-GENERATED BETAFLIGHT TUNING ---\n';
    tuningCommands += `# Profile for: ${frameMaterial}\n`;

    if (frameMaterial === 'Carbon Fiber') {
      tuningCommands += 'set dyn_notch_count = 1\n';
      tuningCommands += 'set dyn_notch_q = 300\n';
      tuningCommands += 'set gyro_lowpass_hz = 150\n';
      tuningCommands += 'set dterm_lowpass_hz = 150\n';
      tuningCommands += 'save\n';
    } else {
      // 3D Printed PLA/ABS
      tuningCommands += 'set dyn_notch_count = 3\n';
      tuningCommands += 'set dyn_notch_q = 150\n';
      tuningCommands += 'set gyro_lowpass_hz = 90\n';
      tuningCommands += 'set dterm_lowpass_hz = 90\n';
      tuningCommands += 'set p_pitch = 30\n';
      tuningCommands += 'set p_roll = 30\n';
      tuningCommands += 'set d_pitch = 20\n';
      tuningCommands += 'set d_roll = 20\n';
      tuningCommands += 'save\n';
    }

    return NextResponse.json({
      tunedCli: cliText + tuningCommands
    });
  } catch (error) {
    console.error('Error processing CLI:', error);
    return NextResponse.json({ error: 'Failed to process CLI dump' }, { status: 500 });
  }
}
