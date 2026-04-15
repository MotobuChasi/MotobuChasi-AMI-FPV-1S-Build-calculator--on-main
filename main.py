from fastapi import FastAPI, UploadFile, File, Form
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="1S Micro Quadcopter Tuning API")

class ComponentData(BaseModel):
    frame_material: str
    motor_size: str
    prop_size: str
    battery_mah: int

# Mock Database for Component Specs
MOTORS = {
    "0702": {"weight": 1.5, "thrust": 28, "max_amps": 4},
    "0802": {"weight": 1.8, "thrust": 35, "max_amps": 5},
    "1002": {"weight": 2.5, "thrust": 48, "max_amps": 7},
    "1102": {"weight": 2.8, "thrust": 55, "max_amps": 8},
    "1202.5": {"weight": 4.4, "thrust": 75, "max_amps": 10}
}

PROPS = {
    "1.2": {"weight": 0.2, "thrust_mod": 0.8},
    "1.6": {"weight": 0.3, "thrust_mod": 1.0},
    "2": {"weight": 0.5, "thrust_mod": 1.2},
    "2.5": {"weight": 0.8, "thrust_mod": 1.5},
    "3": {"weight": 1.2, "thrust_mod": 1.8},
    "3.5": {"weight": 1.6, "thrust_mod": 2.1}
}

FRAMES = {
    "Carbon Fiber": {"weight": 5.0},
    "3D Printed PLA": {"weight": 7.5},
    "3D Printed ABS": {"weight": 6.5}
}

@app.post("/api/calculate-stats")
def calculate_stats(data: ComponentData):
    motor = MOTORS.get(data.motor_size, MOTORS["0802"])
    prop = PROPS.get(data.prop_size, PROPS["1.6"])
    frame = FRAMES.get(data.frame_material, FRAMES["Carbon Fiber"])
    
    # 1. Weights
    dry_weight = frame["weight"] + (motor["weight"] * 4) + (prop["weight"] * 4) + 6.0 # 6g for AIO/Cam
    battery_weight = (data.battery_mah / 1000) * 25.0 # Approx 25g per 1Ah for 1S LiHV
    total_weight = dry_weight + battery_weight
    
    # 2. Thrust
    total_thrust = (motor["thrust"] * prop["thrust_mod"]) * 4
    
    # 3. Math Engine
    twr = total_thrust / total_weight if total_weight > 0 else 0
    payload_capacity = (total_thrust / 2) - dry_weight
    
    # Flight Time Estimation
    max_system_amps = motor["max_amps"] * 4
    hover_throttle = total_weight / total_thrust if total_thrust > 0 else 1
    average_amp_draw = max_system_amps * hover_throttle * 1.2 # 1.2 factor for forward flight
    
    flight_time = 0
    if average_amp_draw > 0:
        flight_time = ((data.battery_mah / 1000) * 0.8) / average_amp_draw * 60

    return {
        "twr": round(twr, 2),
        "flight_time_mins": round(flight_time, 2),
        "payload_capacity_g": round(payload_capacity, 2),
        "total_weight_g": round(total_weight, 2),
        "total_thrust_g": round(total_thrust, 2)
    }

@app.post("/api/tune-cli")
async def tune_cli(
    frame_material: str = Form(...),
    cli_file: Optional[UploadFile] = File(None)
):
    original_cli = ""
    if cli_file:
        content = await cli_file.read()
        original_cli = content.decode("utf-8")
        
    tuning_commands = "\n# --- AUTO-GENERATED BETAFLIGHT TUNING ---\n"
    tuning_commands += f"# Profile for: {frame_material}\n"
    
    if frame_material == "Carbon Fiber":
        tuning_commands += "set dyn_notch_count = 1\n"
        tuning_commands += "set dyn_notch_q = 300\n"
        tuning_commands += "set gyro_lowpass_hz = 150\n"
        tuning_commands += "set dterm_lowpass_hz = 150\n"
        tuning_commands += "save\n"
    else:
        # 3D Printed PLA/ABS
        tuning_commands += "set dyn_notch_count = 3\n"
        tuning_commands += "set dyn_notch_q = 150\n"
        tuning_commands += "set gyro_lowpass_hz = 90\n"
        tuning_commands += "set dterm_lowpass_hz = 90\n"
        tuning_commands += "set p_pitch = 30\n"
        tuning_commands += "set p_roll = 30\n"
        tuning_commands += "set d_pitch = 20\n"
        tuning_commands += "set d_roll = 20\n"
        tuning_commands += "save\n"
        
    return {
        "tuned_cli": original_cli + tuning_commands
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
