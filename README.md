# Azwad Wakif Rajin

Mechanical Engineering undergraduate at BUET. Software and Autonomy Division Lead at Team Interplanetar, BUET's Mars rover team.

I write control, navigation and simulation software for ground and aerial robots. I am looking for research and internship roles in robotics.

[Portfolio](https://wakifrajin.github.io/portfolio/) | [LinkedIn](https://www.linkedin.com/in/azwadwakif)

## Selected work

### [VENTRA](https://github.com/WakifRajin/VENTRA): indoor quadrotor without GPS

PX4, ROS 2 Jazzy, Nav2, SLAM Toolbox, Python. Group project, 2026. [Video](https://www.youtube.com/watch?v=l8zfifEWvgo)

<a href="https://github.com/WakifRajin/VENTRA"><img src="https://raw.githubusercontent.com/WakifRajin/VENTRA/HEAD/docs/images/corridor_flight_3d.jpg" width="480" alt="VENTRA flying in a corridor, with the live 3D reconstruction overlaid" /></a>

- LiDAR scan matching and SLAM produce a map-frame pose that EKF2 fuses as external vision. This removed the position resets seen with optical flow alone.
- Explores and maps indoor spaces with a frontier explorer, Nav2 and a velocity filter limited by braking distance.
- Logged a 283 s indoor flight without GPS, holding altitude with a standard deviation of 0.07 m.
- A separate mode without SLAM inspects vertical shafts. It completed a 24.8 m descent and return in PX4 SITL.

### roverOS: Mars rover control software

Python, ROS 2, CAN, WebSocket. Team Interplanetar, 2025 to present. Private repository.

- One stack for drive control, safety, radio links, health monitoring, cameras and simulation, operated from a web console at the base station.
- Follows the [PyQt operator console](https://github.com/WakifRajin/combined_rover_gui) I wrote for the European Rover Challenge Remote 2025.

### swerve_rl: learned rough-terrain driving

MuJoCo MJX, Brax PPO, Python. Ongoing research, simulation only, 2026. Private repository.

- Compares a learned policy for a four-wheel swerve rover with five hand-coded drive modes on identical episodes (6,144 per controller without faults, 3,072 per fault type).
- On balanced slopes the policy matches the success rate of the best hand-coded modes. When a steering motor fails, crab steering is still the most reliable.

### [rover-sim](https://github.com/WakifRajin/rover-sim): Mars rover simulator

Unity, C#, ROS 2. 2026.

- Four-wheel independent steering with Ackermann, crab and swerve modes, all built on the rover's URDF.
- Publishes LiDAR, depth, RGB, IMU, odometry and TF to ROS, and takes `cmd_vel` as input.

### [px4_ulog_analyzer](https://github.com/WakifRajin/px4_ulog_analyzer): PX4 flight log analysis

Python, PySide6, SciPy. 2026.

- Overlays several flights and plots vibration spectra, motor saturation and IMU consistency.
- Measures step-response overshoot, rise time and settling time, and estimates battery internal resistance.

## Other repositories

| Repository | Description |
|---|---|
| [arm_web_gui](https://github.com/WakifRajin/arm_web_gui) | Browser control for a 6-DOF rover arm over CAN, with E-stop and a bus watchdog |
| [drone_sim_unity](https://github.com/WakifRajin/drone_sim_unity) | Quadrotor simulator in Unity with ROS control, camera streaming and weather scenes |
| [ssh-portal](https://github.com/WakifRajin/ssh-portal) | Files, terminals and remote desktop for LAN machines in a browser tab, over SSH |
| [win11-desktop-linux](https://github.com/WakifRajin/win11-desktop-linux) | Windows 11 style taskbar, File Explorer and Task Manager for GNOME |
| [localShare](https://github.com/WakifRajin/localShare) | Peer-to-peer chat, shared document and file transfer over WebRTC |

## Results and certifications

- 8th place, European Rover Challenge Remote 2025 (Team Interplanetar)
- 1st place, Intra-BUET Soccer Bot Challenge 2024
- Certified SOLIDWORKS Professional (2026) and Associate (2024)

## Tools

- **Robotics:** ROS 2, Nav2, SLAM Toolbox, PX4, ArduPilot, MAVROS
- **Simulation:** Unity, Gazebo, SITL, MATLAB/Simulink
- **Languages:** Python, C++, C, C#, JavaScript
- **Hardware:** CAN, ESP32, Arduino, Raspberry Pi, Jetson, SOLIDWORKS

## GitHub statistics

<!-- stats:start -->
```text
Contributions (last 12 months)  1,851
Commits (all time)                545
Repositories                       67
Stars                              39

Languages (by code size)
-------------------------------------
JavaScript                      53.0%
Python                          29.8%
C#                              12.0%
TypeScript                       2.1%
Java                             1.1%
Shell                            0.7%
Other                            1.2%
```
<!-- stats:end -->

<img src="https://px.wakifrajin-2b2.workers.dev/" alt="" width="1" height="1">
