import axios from "thesvg/axios";
import claude from "thesvg/claude";
import claudeCode from "thesvg/claude-code";
import cloudinary from "thesvg/cloudinary";
import docker from "thesvg/docker";
import expo from "thesvg/expo";
import express from "thesvg/expressdotjs";
import fastify from "thesvg/fastify";
import figma from "thesvg/figma";
import github from "thesvg/github";
import googleCloud from "thesvg/googlecloud";
import heroui from "thesvg/heroui";
import instagram from "thesvg/instagram";
import javascript from "thesvg/javascript";
import linkedin from "thesvg/linkedin";
import maplibre from "thesvg/maplibre";
import mcp from "thesvg/model-context-protocol";
import mongodb from "thesvg/mongodb";
import motion from "thesvg/motion";
import mysql from "thesvg/mysql";
import node from "thesvg/nodedotjs";
import postman from "thesvg/postman";
import react from "thesvg/react";
import redis from "thesvg/redis";
import socketio from "thesvg/socketdotio";
import tailwind from "thesvg/tailwindcss";
import typescript from "thesvg/typescript";
import vite from "thesvg/vite";
import zod from "thesvg/zod";
import type { iconMask } from "@/lib/icon-mask";
import type { IconKey } from "./icon-keys";

type SvgIcon = Parameters<typeof iconMask>[0];

/** Server-only: SVG strings. The Record type forces one entry per key. */
export const ICONS: Record<IconKey, SvgIcon> = {
  axios, claude, "claude-code": claudeCode, cloudinary, docker, expo, express, fastify, figma, github,
  "google-cloud": googleCloud, heroui, instagram, javascript, linkedin, maplibre, mcp, mongodb, motion,
  mysql, node, postman, react, redis, socketio, tailwind, typescript, vite, zod,
};
